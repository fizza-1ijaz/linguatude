'use strict';

const {FieldValue, Timestamp} = require('firebase-admin/firestore');
const {HttpsError} = require('firebase-functions/v2/https');
const {
  EXAMS,
  allowancesFor,
  buildFreeEntitlement,
  calendarMonthCycle,
  isStoreLocked,
  paidCycle,
  zeroCounters,
} = require('./entitlement');

const ALLOWED_ORIGINS = new Set([
  'https://linguatude.com',
  'https://www.linguatude.com',
  'https://linguatude.vercel.app',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return '';
  }
}

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  const localHost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (localHost && (parsed.protocol === 'http:' || parsed.protocol === 'https:')) return true;
  return parsed.protocol === 'https:' && /^linguatude(?:-[a-z0-9-]+)?\.vercel\.app$/.test(parsed.hostname);
}

function assertReturnUrl(url, fallbackPath) {
  const site = process.env.LINGUATUDE_SITE_URL || 'https://linguatude.com';
  const candidate = typeof url === 'string' && url ? url : `${site}${fallbackPath}`;
  const origin = originOf(candidate);
  if (!isAllowedOrigin(origin) && origin !== originOf(site)) {
    throw new HttpsError('invalid-argument', 'Return URL is not allowed.');
  }
  return candidate;
}

function planFromPriceId(priceId, monthlyId, quarterlyId) {
  if (priceId && quarterlyId && priceId === quarterlyId) return 'quarterly';
  if (priceId && monthlyId && priceId === monthlyId) return 'monthly';
  return null;
}

function subscriptionPriceId(subscription) {
  const item = subscription?.items?.data?.[0];
  return item?.price?.id || item?.plan?.id || null;
}

function periodEndMs(subscription) {
  const end = subscription?.current_period_end;
  return typeof end === 'number' ? end * 1000 : null;
}

function periodStartMs(subscription) {
  const start = subscription?.current_period_start || subscription?.start_date;
  return typeof start === 'number' ? start * 1000 : Date.now();
}

function mapSubscriptionState(subscription) {
  const status = subscription?.status;
  const cancelAtEnd = subscription?.cancel_at_period_end === true;
  if (status === 'trialing') return cancelAtEnd ? 'trial_cancelled' : 'trial';
  if (status === 'active') return cancelAtEnd ? 'paid_cancelled' : 'paid';
  if (status === 'past_due' || status === 'unpaid') return 'past_due';
  if (status === 'canceled' || status === 'incomplete_expired') return 'expired';
  return null;
}

async function readEntitlements(db, uid) {
  const out = {};
  for (const examId of EXAMS) {
    const snap = await db.doc(`users/${uid}/entitlements/${examId}`).get();
    out[examId] = snap.exists ? snap.data() : null;
  }
  return out;
}

async function anyStoreBillingActive(db, uid) {
  const ents = await readEntitlements(db, uid);
  return EXAMS.some((examId) => isStoreLocked(ents[examId]));
}

async function trialAlreadyUsed(db, uid) {
  const ents = await readEntitlements(db, uid);
  return EXAMS.some((examId) => ents[examId]?.trialUsed === true);
}

async function rememberCustomer(db, uid, customerId, subscriptionId) {
  const batch = db.batch();
  batch.set(db.doc(`users/${uid}`), {
    stripeCustomerId: customerId || null,
    stripeSubscriptionId: subscriptionId || null,
    updatedAt: FieldValue.serverTimestamp(),
  }, {merge: true});
  if (customerId) {
    batch.set(db.doc(`stripe_customers/${customerId}`), {
      uid,
      updatedAt: FieldValue.serverTimestamp(),
    }, {merge: true});
  }
  await batch.commit();
}

async function uidForCustomer(db, customerId) {
  if (!customerId) return null;
  const snap = await db.doc(`stripe_customers/${customerId}`).get();
  return snap.exists ? snap.data().uid || null : null;
}

function statePatch(state, plan, startMs, endMs, now) {
  const caps = allowancesFor(state);
  const meta = {
    state,
    plan: plan || null,
    source: 'stripe',
    aiAllowance: caps.aiAllowance,
    mockAllowance: caps.mockAllowance,
    updatedAt: FieldValue.serverTimestamp(),
  };
  if (state === 'expired') {
    const cycle = calendarMonthCycle(now);
    return {
      ...meta,
      ...zeroCounters(),
      previousState: 'paid',
      cycleStart: cycle.cycleStart,
      cycleEnd: cycle.cycleEnd,
      currentPeriodEnd: cycle.cycleEnd,
    };
  }
  if (state === 'trial' || state === 'trial_cancelled') {
    return {
      ...meta,
      trialUsed: true,
      ...zeroCounters(),
      cycleStart: Timestamp.fromMillis(startMs),
      cycleEnd: Timestamp.fromMillis(endMs != null ? endMs : startMs + 7 * 86400000),
      currentPeriodEnd: Timestamp.fromMillis(endMs != null ? endMs : startMs + 7 * 86400000),
    };
  }
  return {
    ...meta,
    ...zeroCounters(),
    ...paidCycle(startMs, endMs),
  };
}

/**
 * Apply a Stripe subscription to both exam entitlements.
 * Never overwrites an active App Store / Google Play entitlement.
 */
async function applyStripeSubscription({
  db,
  uid,
  subscription,
  monthlyPriceId,
  quarterlyPriceId,
  eventId,
  now = new Date(),
}) {
  if (eventId) {
    try {
      await db.doc(`stripe_events/${eventId}`).create({
        uid,
        type: 'subscription',
        receivedAt: FieldValue.serverTimestamp(),
      });
    } catch (err) {
      if (err.code === 6 || err.code === 'already-exists') {
        return {applied: false, reason: 'duplicate_event'};
      }
      throw err;
    }
  }

  const state = mapSubscriptionState(subscription);
  if (!state) return {applied: false, reason: 'ignored_status'};

  const priceId = subscriptionPriceId(subscription);
  const plan =
    planFromPriceId(priceId, monthlyPriceId, quarterlyPriceId) ||
    (subscription?.metadata?.plan === 'quarterly' ? 'quarterly' : null) ||
    (subscription?.metadata?.plan === 'monthly' ? 'monthly' : null);

  const startMs = periodStartMs(subscription);
  const endMs = periodEndMs(subscription);
  const results = {};

  for (const examId of EXAMS) {
    const ref = db.doc(`users/${uid}/entitlements/${examId}`);
    results[examId] = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const prev = snap.exists ? snap.data() : buildFreeEntitlement(now);

      if (isStoreLocked(prev)) {
        return {changed: false, reason: 'store_billing_active'};
      }
      if (state === 'expired' && prev.source && prev.source !== 'stripe') {
        return {changed: false, reason: 'not_stripe_source'};
      }

      const patch = statePatch(state, plan || prev.plan || null, startMs, endMs, now);
      const prevEnd = prev.currentPeriodEnd?.toMillis?.() ?? null;
      const samePeriod = prevEnd != null && endMs != null && Math.abs(prevEnd - endMs) < 2000;
      const sameStripePlan = prev.source === 'stripe' && prev.plan === patch.plan;
      if (state !== 'expired' && sameStripePlan && samePeriod) {
        // Status-only updates (cancel at period end, resume) keep usage counters.
        delete patch.aiUsed;
        delete patch.aiReserved;
        delete patch.mockUsed;
        delete patch.mockReserved;
        delete patch.aiReservations;
        delete patch.aiConsumed;
        delete patch.mockReservations;
        delete patch.mockConsumed;
        if (prev.trialUsed === true) patch.trialUsed = true;
      }
      if (snap.exists) tx.set(ref, patch, {merge: true});
      else tx.set(ref, {...prev, ...patch});
      return {changed: true, state};
    });
  }

  await rememberCustomer(
    db,
    uid,
    typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id,
    subscription.id,
  );

  return {applied: true, uid, results};
}

module.exports = {
  ALLOWED_ORIGINS,
  assertReturnUrl,
  anyStoreBillingActive,
  trialAlreadyUsed,
  rememberCustomer,
  uidForCustomer,
  applyStripeSubscription,
  mapSubscriptionState,
  planFromPriceId,
};
