'use strict';

const {initializeApp, getApps} = require('firebase-admin/app');
const {getFirestore} = require('firebase-admin/firestore');
const {setGlobalOptions} = require('firebase-functions/v2');
const {onCall, onRequest, HttpsError} = require('firebase-functions/v2/https');
const {defineSecret} = require('firebase-functions/params');
const {logger} = require('firebase-functions');
const Stripe = require('stripe');
const {
  assertReturnUrl,
  anyStoreBillingActive,
  trialAlreadyUsed,
  rememberCustomer,
  uidForCustomer,
  applyStripeSubscription,
} = require('./lib/stripe-billing');
const {
  syncWebFreeCredits,
  recordWebFreeCreditUse,
} = require('./lib/free-credits');

if (!getApps().length) {
  initializeApp();
}

setGlobalOptions({region: 'us-central1'});

const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');
const stripeWebhookSecret = defineSecret('STRIPE_WEBHOOK_SECRET');
const stripePriceMonthly = defineSecret('STRIPE_PRICE_MONTHLY');
const stripePriceQuarterly = defineSecret('STRIPE_PRICE_QUARTERLY');

const STRIPE_SECRETS = [
  stripeSecretKey,
  stripeWebhookSecret,
  stripePriceMonthly,
  stripePriceQuarterly,
];

function stripeClient() {
  const key = stripeSecretKey.value();
  if (!key || key === 'unset') {
    throw new HttpsError(
      'failed-precondition',
      'Stripe is not configured yet. Add the Stripe keys in Secret Manager.',
    );
  }
  return new Stripe(key);
}

function priceIdFor(plan) {
  const id = plan === 'quarterly' ? stripePriceQuarterly.value() : stripePriceMonthly.value();
  if (!id || id === 'unset' || !String(id).startsWith('price_')) {
    throw new HttpsError(
      'failed-precondition',
      'Stripe price IDs are not configured yet.',
    );
  }
  return id;
}

function requireUid(request) {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in to continue.');
  return uid;
}

function asPlan(value) {
  if (value === 'quarterly' || value === '3month' || value === '3months') return 'quarterly';
  if (value === 'monthly') return 'monthly';
  throw new HttpsError('invalid-argument', 'Choose monthly or 3 months.');
}

exports.syncWebFreeCredits = onCall(async (request) => {
  const uid = requireUid(request);
  try {
    return await syncWebFreeCredits({
      db: getFirestore(),
      uid,
      deviceId: request.data?.deviceId,
    });
  } catch (err) {
    if (err && err.code === 'invalid-argument') {
      throw new HttpsError('invalid-argument', err.message);
    }
    logger.error('syncWebFreeCredits failed', {err: String(err)});
    throw new HttpsError('internal', 'Could not check free credits.');
  }
});

exports.recordWebFreeCreditUse = onCall(async (request) => {
  const uid = requireUid(request);
  try {
    return await recordWebFreeCreditUse({
      db: getFirestore(),
      uid,
      deviceId: request.data?.deviceId,
    });
  } catch (err) {
    if (err && err.code === 'invalid-argument') {
      throw new HttpsError('invalid-argument', err.message);
    }
    logger.error('recordWebFreeCreditUse failed', {err: String(err)});
    throw new HttpsError('internal', 'Could not record free credit use.');
  }
});

exports.createStripeCheckout = onCall({secrets: STRIPE_SECRETS}, async (request) => {
  const uid = requireUid(request);
  const plan = asPlan(request.data?.plan);
  const wantTrial = request.data?.trial === true;
  const db = getFirestore();

  if (await anyStoreBillingActive(db, uid)) {
    throw new HttpsError(
      'failed-precondition',
      'This account already has an App Store or Google Play subscription. Manage that plan in the mobile app.',
    );
  }

  const stripe = stripeClient();
  const userSnap = await db.doc(`users/${uid}`).get();
  const existingCustomer = userSnap.exists ? userSnap.data().stripeCustomerId : null;
  const email = request.auth?.token?.email || undefined;

  let customerId = existingCustomer;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email,
      metadata: {firebaseUid: uid},
    });
    customerId = customer.id;
    await rememberCustomer(db, uid, customerId, null);
  }

  const trialOk = wantTrial && !(await trialAlreadyUsed(db, uid));
  const successUrl = assertReturnUrl(
    request.data?.successUrl,
    '/dashboard/premium/welcome?checkout=success',
  );
  const cancelUrl = assertReturnUrl(
    request.data?.cancelUrl,
    '/pricing?checkout=cancelled',
  );

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    client_reference_id: uid,
    line_items: [{price: priceIdFor(plan), quantity: 1}],
    success_url: successUrl.includes('{CHECKOUT_SESSION_ID}')
      ? successUrl
      : `${successUrl}${successUrl.includes('?') ? '&' : '?'}session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: cancelUrl,
    allow_promotion_codes: true,
    metadata: {firebaseUid: uid, plan, trial: trialOk ? '1' : '0'},
    subscription_data: {
      metadata: {firebaseUid: uid, plan},
      ...(trialOk ? {trial_period_days: 7} : {}),
    },
  });

  return {url: session.url, id: session.id, trial: trialOk};
});

exports.syncStripeCheckout = onCall({secrets: STRIPE_SECRETS}, async (request) => {
  const uid = requireUid(request);
  const sessionId = typeof request.data?.sessionId === 'string' ? request.data.sessionId.trim() : '';
  if (!sessionId.startsWith('cs_')) {
    throw new HttpsError('invalid-argument', 'Checkout session is missing.');
  }

  const stripe = stripeClient();
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const owner = session.client_reference_id || session.metadata?.firebaseUid;
  if (owner !== uid) {
    throw new HttpsError('permission-denied', 'This checkout does not belong to your account.');
  }
  if (session.status !== 'complete' || !session.subscription) {
    throw new HttpsError('failed-precondition', 'Checkout is not complete yet.');
  }

  const subscriptionId = typeof session.subscription === 'string'
    ? session.subscription
    : session.subscription.id;
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const result = await applyStripeSubscription({
    db: getFirestore(),
    uid,
    subscription,
    monthlyPriceId: stripePriceMonthly.value(),
    quarterlyPriceId: stripePriceQuarterly.value(),
    eventId: `sync_${sessionId}`,
  });
  return {applied: result.applied !== false, reason: result.reason || null};
});

exports.createStripePortal = onCall({secrets: STRIPE_SECRETS}, async (request) => {
  const uid = requireUid(request);
  const db = getFirestore();
  const snap = await db.doc(`users/${uid}`).get();
  const customerId = snap.exists ? snap.data().stripeCustomerId : null;
  if (!customerId) {
    throw new HttpsError(
      'failed-precondition',
      'No web subscription was found for this account.',
    );
  }

  const stripe = stripeClient();
  const returnUrl = assertReturnUrl(
    request.data?.returnUrl,
    '/dashboard/account/subscription',
  );
  const portal = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });
  return {url: portal.url};
});

exports.stripeWebhook = onRequest(
  {secrets: STRIPE_SECRETS, cors: false, invoker: 'public'},
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).send('Method Not Allowed');
      return;
    }

    const secret = stripeWebhookSecret.value();
    if (!secret || secret === 'unset') {
      logger.error('STRIPE_WEBHOOK_SECRET is not configured');
      res.status(500).send('Webhook secret missing');
      return;
    }

    const stripe = new Stripe(stripeSecretKey.value());
    let event;
    try {
      event = stripe.webhooks.constructEvent(
        req.rawBody,
        req.headers['stripe-signature'],
        secret,
      );
    } catch (err) {
      logger.warn('Stripe signature verification failed', err.message);
      res.status(400).send('Invalid signature');
      return;
    }

    const db = getFirestore();
    try {
      await handleStripeEvent(db, stripe, event);
      res.status(200).json({received: true});
    } catch (err) {
      logger.error('Stripe webhook failed', err);
      res.status(500).send('Webhook handler failed');
    }
  },
);

async function handleStripeEvent(db, stripe, event) {
  const monthlyPriceId = stripePriceMonthly.value();
  const quarterlyPriceId = stripePriceQuarterly.value();

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const uid = session.client_reference_id || session.metadata?.firebaseUid;
    if (!uid || !session.subscription) return;
    const subscription = await stripe.subscriptions.retrieve(String(session.subscription));
    await applyStripeSubscription({
      db,
      uid,
      subscription,
      monthlyPriceId,
      quarterlyPriceId,
      eventId: event.id,
    });
    return;
  }

  if (
    event.type === 'customer.subscription.created' ||
    event.type === 'customer.subscription.updated' ||
    event.type === 'customer.subscription.deleted'
  ) {
    const subscription = event.data.object;
    const customerId = typeof subscription.customer === 'string'
      ? subscription.customer
      : subscription.customer?.id;
    const uid =
      subscription.metadata?.firebaseUid ||
      (await uidForCustomer(db, customerId));
    if (!uid) {
      logger.warn('Stripe subscription without a Linguatude uid', subscription.id);
      return;
    }
    await applyStripeSubscription({
      db,
      uid,
      subscription,
      monthlyPriceId,
      quarterlyPriceId,
      eventId: event.id,
    });
    return;
  }

  if (event.type === 'invoice.paid' || event.type === 'invoice.payment_failed') {
    const invoice = event.data.object;
    if (!invoice.subscription) return;
    const subscription = await stripe.subscriptions.retrieve(String(invoice.subscription));
    const customerId = typeof subscription.customer === 'string'
      ? subscription.customer
      : subscription.customer?.id;
    const uid =
      subscription.metadata?.firebaseUid ||
      (await uidForCustomer(db, customerId));
    if (!uid) return;
    await applyStripeSubscription({
      db,
      uid,
      subscription,
      monthlyPriceId,
      quarterlyPriceId,
      eventId: event.id,
    });
  }
}
