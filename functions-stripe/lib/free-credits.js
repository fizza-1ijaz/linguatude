'use strict';

const {FieldValue} = require('firebase-admin/firestore');

const FREE_STATES = new Set(['free', 'expired']);
const PAID_STATES = new Set([
  'trial',
  'trial_cancelled',
  'paid',
  'paid_cancelled',
  'past_due',
]);
const DEVICE_ID = /^[A-Za-z0-9_-]{8,64}$/;

function deviceRef(db, deviceId) {
  return db.doc(`freeCreditDevices/${deviceId}`);
}

function cleanDeviceId(deviceId) {
  if (typeof deviceId !== 'string' || !DEVICE_ID.test(deviceId)) {
    const err = new Error('A valid deviceId is required.');
    err.code = 'invalid-argument';
    throw err;
  }
  return deviceId;
}

function usedFreeCredits(ent) {
  if (!ent || ent.freeCreditsBlocked === true) return false;
  if (!FREE_STATES.has(ent.state || 'free')) return false;
  return (Number(ent.aiUsed) || 0) > 0 || (Number(ent.aiReserved) || 0) > 0;
}

function isPaidLike(ent) {
  return PAID_STATES.has(ent?.state);
}

function isFreeLike(ent) {
  return FREE_STATES.has(ent?.state || 'free');
}

function hasFreeEntitlement(entitlements) {
  return entitlements.some((row) => isFreeLike(row.data) && !isPaidLike(row.data));
}

function stringList(value) {
  return Array.isArray(value) ? value.filter((x) => typeof x === 'string') : [];
}

async function loadEntitlements(db, uid) {
  const snap = await db.collection(`users/${uid}/entitlements`).get();
  return snap.docs.map((doc) => ({id: doc.id, ref: doc.ref, data: doc.data() || {}}));
}

async function blockFreeEntitlements(db, uid) {
  const rows = await loadEntitlements(db, uid);
  const batch = db.batch();
  let writes = 0;
  for (const row of rows) {
    if (isPaidLike(row.data)) continue;
    if (!isFreeLike(row.data)) continue;
    const allowance = Number(row.data.aiAllowance) || 5;
    batch.set(row.ref, {
      aiAllowance: allowance,
      aiUsed: allowance,
      aiReserved: 0,
      freeCreditsBlocked: true,
      updatedAt: FieldValue.serverTimestamp(),
    }, {merge: true});
    writes += 1;
  }
  if (writes) await batch.commit();
  return writes;
}

function stillHasUnusedFreeCredits(entitlements) {
  return entitlements.some((row) => {
    if (isPaidLike(row.data) || !isFreeLike(row.data)) return false;
    const allowance = Number(row.data.aiAllowance) || 5;
    const used = (Number(row.data.aiUsed) || 0) + (Number(row.data.aiReserved) || 0);
    return used < allowance;
  });
}

/**
 * Website free-credit guard.
 * - The same account keeps the credits it already used on mobile or web.
 * - A new free account on a device that already used free credits gets none.
 * - A free account that already consumed credits does not get a fresh allowance.
 */
async function syncWebFreeCredits({db, uid, deviceId}) {
  const id = cleanDeviceId(deviceId);
  const entitlements = await loadEntitlements(db, uid);
  const accountUsed = entitlements.some((row) => usedFreeCredits(row.data));
  const paidAll = entitlements.length > 0 && entitlements.every((row) => isPaidLike(row.data));
  const ledgerRef = deviceRef(db, id);
  const userRef = db.doc(`users/${uid}`);

  const decision = await db.runTransaction(async (tx) => {
    const [ledgerSnap, userSnap] = await Promise.all([tx.get(ledgerRef), tx.get(userRef)]);
    const ledger = ledgerSnap.exists ? ledgerSnap.data() || {} : {};
    const uids = stringList(ledger.uids);
    const blocked = stringList(ledger.blockedUids);
    const userData = userSnap.exists ? userSnap.data() || {} : {};
    const userUsed = userData.freeCreditsConsumed === true;
    const userBlocked = userData.freeCreditsBlocked === true;
    const knownAccount = uids.includes(uid) || blocked.includes(uid);

    // Only a real free-credit use marks this browser. A blocked account
    // must not lock a browser that has never used free credits.
    if (accountUsed) {
      if (!uids.includes(uid)) uids.push(uid);
      tx.set(ledgerRef, {
        used: true,
        uids,
        blockedUids: blocked,
        updatedAt: FieldValue.serverTimestamp(),
      }, {merge: true});
      tx.set(userRef, {
        freeCreditsConsumed: true,
        updatedAt: FieldValue.serverTimestamp(),
      }, {merge: true});
    }

    const blockNewAccount = !paidAll && ledger.used === true && !knownAccount && !accountUsed && !userUsed && !userBlocked;
    const reclaimAccount = !paidAll && (
      blocked.includes(uid) ||
      userBlocked ||
      (userUsed && !accountUsed)
    );
    return {blockNewAccount, reclaimAccount};
  });

  if (!decision.blockNewAccount && !decision.reclaimAccount) {
    return {ok: true, blocked: false};
  }

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ledgerRef);
    const ledger = snap.exists ? snap.data() || {} : {};
    const blocked = stringList(ledger.blockedUids);
    if (!blocked.includes(uid)) blocked.push(uid);
    // Keep an unused browser unmarked when we are only reclaiming an
    // account that was already blocked somewhere else.
    if (ledger.used === true || decision.blockNewAccount) {
      tx.set(ledgerRef, {
        used: true,
        blockedUids: blocked,
        updatedAt: FieldValue.serverTimestamp(),
      }, {merge: true});
    }
    tx.set(userRef, {
      freeCreditsConsumed: true,
      freeCreditsBlocked: true,
      updatedAt: FieldValue.serverTimestamp(),
    }, {merge: true});
  });

  // Entitlements can be seeded a moment later. Zero any free allowance that
  // is already there, and zero it again if a fresh seed landed in between.
  await blockFreeEntitlements(db, uid);
  const after = await loadEntitlements(db, uid);
  if (stillHasUnusedFreeCredits(after)) {
    await blockFreeEntitlements(db, uid);
  }
  return {ok: true, blocked: true};
}

async function recordWebFreeCreditUse({db, uid, deviceId}) {
  const id = cleanDeviceId(deviceId);
  // Check the device before recording this account, so a blocked account
  // cannot add itself to the device and keep the free allowance.
  const first = await syncWebFreeCredits({db, uid, deviceId: id});
  if (first.blocked) return first;

  const entitlements = await loadEntitlements(db, uid);
  const paidOnly = entitlements.length > 0 && !hasFreeEntitlement(entitlements);
  if (paidOnly) return first;

  const ledgerRef = deviceRef(db, id);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ledgerRef);
    const ledger = snap.exists ? snap.data() || {} : {};
    const uids = stringList(ledger.uids);
    if (!uids.includes(uid)) uids.push(uid);
    tx.set(ledgerRef, {
      used: true,
      uids,
      updatedAt: FieldValue.serverTimestamp(),
    }, {merge: true});
  });
  return syncWebFreeCredits({db, uid, deviceId: id});
}

module.exports = {
  cleanDeviceId,
  syncWebFreeCredits,
  recordWebFreeCreditUse,
};
