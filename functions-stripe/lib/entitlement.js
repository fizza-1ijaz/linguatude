'use strict';

const {FieldValue, Timestamp} = require('firebase-admin/firestore');

const EXAMS = ['pte', 'ielts_ac'];
const STORE_SOURCES = new Set(['apple', 'google']);
const ACTIVE_STATES = new Set([
  'trial',
  'trial_cancelled',
  'paid',
  'paid_cancelled',
  'past_due',
]);

function calendarMonthCycle(now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return {
    cycleStart: Timestamp.fromDate(start),
    cycleEnd: Timestamp.fromDate(end),
  };
}

function allowancesFor(state) {
  switch (state) {
    case 'free':
    case 'expired':
      return {aiAllowance: 5, mockAllowance: 0};
    case 'trial':
    case 'trial_cancelled':
      return {aiAllowance: 25, mockAllowance: 1};
    case 'paid':
    case 'paid_cancelled':
    case 'past_due':
      return {aiAllowance: 100, mockAllowance: 3};
    default:
      return {aiAllowance: 5, mockAllowance: 0};
  }
}

function buildFreeEntitlement(now = new Date()) {
  const cycle = calendarMonthCycle(now);
  return {
    state: 'free',
    plan: null,
    source: null,
    trialUsed: false,
    aiAllowance: 5,
    aiUsed: 0,
    aiReserved: 0,
    mockAllowance: 0,
    mockUsed: 0,
    mockReserved: 0,
    aiReservations: {},
    aiConsumed: {},
    mockReservations: {},
    mockConsumed: {},
    cycleStart: cycle.cycleStart,
    cycleEnd: cycle.cycleEnd,
    currentPeriodEnd: cycle.cycleEnd,
    updatedAt: FieldValue.serverTimestamp(),
  };
}

function zeroCounters() {
  return {
    aiUsed: 0,
    aiReserved: 0,
    mockUsed: 0,
    mockReserved: 0,
    aiReservations: {},
    aiConsumed: {},
    mockReservations: {},
    mockConsumed: {},
  };
}

function paidCycle(startMs, expirationMs) {
  const start = new Date(startMs);
  const end = new Date(Date.UTC(
    start.getUTCFullYear(),
    start.getUTCMonth() + 1,
    start.getUTCDate(),
    start.getUTCHours(),
    start.getUTCMinutes(),
    start.getUTCSeconds(),
  ));
  return {
    cycleStart: Timestamp.fromMillis(startMs),
    cycleEnd: Timestamp.fromMillis(end.getTime()),
    currentPeriodEnd: Timestamp.fromMillis(
      expirationMs != null ? expirationMs : end.getTime(),
    ),
  };
}

function isStoreLocked(ent) {
  return Boolean(
    ent &&
    STORE_SOURCES.has(ent.source) &&
    ACTIVE_STATES.has(ent.state),
  );
}

module.exports = {
  EXAMS,
  ACTIVE_STATES,
  calendarMonthCycle,
  allowancesFor,
  buildFreeEntitlement,
  zeroCounters,
  paidCycle,
  isStoreLocked,
};
