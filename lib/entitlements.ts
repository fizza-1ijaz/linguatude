import { doc, getDoc, onSnapshot, type Unsubscribe } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { callEnsureEntitlement } from "@/lib/functions-learning";

export type EntitlementState =
  | "free"
  | "trial"
  | "trial_cancelled"
  | "paid"
  | "paid_cancelled"
  | "past_due"
  | "expired"
  | string;

export type EntitlementDoc = {
  state: EntitlementState;
  plan?: "monthly" | "quarterly" | "yearly" | null;
  source?: "apple" | "google" | "stripe" | null;
  trialUsed?: boolean;
  aiAllowance?: number;
  aiUsed?: number;
  aiReserved?: number;
  mockAllowance?: number;
  mockUsed?: number;
  cycleStart?: unknown;
  cycleEnd?: unknown;
  currentPeriodEnd?: unknown;
};

export async function getEntitlement(
  examId: string,
  uid = auth.currentUser?.uid,
): Promise<EntitlementDoc | null> {
  if (!uid) return null;
  const snap = await getDoc(doc(db, "users", uid, "entitlements", examId));
  if (!snap.exists()) return null;
  return snap.data() as EntitlementDoc;
}

export function watchEntitlement(
  examId: string,
  onNext: (ent: EntitlementDoc | null) => void,
  uid = auth.currentUser?.uid,
): Unsubscribe | null {
  if (!uid) {
    onNext(null);
    return null;
  }
  return onSnapshot(
    doc(db, "users", uid, "entitlements", examId),
    (snap) => {
      onNext(snap.exists() ? (snap.data() as EntitlementDoc) : null);
    },
    () => onNext(null),
  );
}

/** Best-effort: ask server to seed Free entitlement for this exam. */
export async function ensureEntitlement(examId: string): Promise<EntitlementDoc | null> {
  try {
    await callEnsureEntitlement(examId);
  } catch (err) {
    console.warn("ensureEntitlement:", err);
  }
  try {
    const { syncWebFreeCredits } = await import("@/lib/free-credits");
    await syncWebFreeCredits();
  } catch (err) {
    console.warn("ensureEntitlement free credits:", err);
  }
  return getEntitlement(examId);
}

/** A 3-month plan gets its allowance again each month. Show that reset
 *  before the server writes it on the next attempt. */
function newMonthDue(ent: EntitlementDoc, now = new Date()): boolean {
  if (ent.state !== "paid" && ent.state !== "paid_cancelled") return false;
  const cycleEnd = asDate(ent.cycleEnd);
  const periodEnd = asDate(ent.currentPeriodEnd);
  if (!cycleEnd || !periodEnd) return false;
  return (
    now.getTime() >= cycleEnd.getTime() &&
    now.getTime() < periodEnd.getTime() &&
    periodEnd.getTime() - cycleEnd.getTime() >= 3 * 86400000
  );
}

export function remainingAi(ent: EntitlementDoc | null | undefined): number | null {
  if (!ent) return null;
  const allowance = Number(ent.aiAllowance ?? 0);
  const used = newMonthDue(ent)
    ? Number(ent.aiReserved ?? 0)
    : Number(ent.aiUsed ?? 0) + Number(ent.aiReserved ?? 0);
  return Math.max(0, allowance - used);
}

export function remainingMocks(
  ent: EntitlementDoc | null | undefined,
): number | null {
  if (!ent) return null;
  const allowance = Number(ent.mockAllowance ?? 0);
  const used = newMonthDue(ent) ? 0 : Number(ent.mockUsed ?? 0);
  return Math.max(0, allowance - used);
}

function asDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === "object" && value !== null && "toDate" in value) {
    const toDate = (value as { toDate?: unknown }).toDate;
    if (typeof toDate === "function") {
      const date = toDate.call(value);
      return date instanceof Date ? date : null;
    }
  }
  return null;
}

export function periodEndLabel(state: string | undefined): string {
  switch (state) {
    case "trial":
      return "Trial ends";
    case "paid":
      return "Renews on";
    case "trial_cancelled":
    case "paid_cancelled":
      return "Access until";
    default:
      return "Period ends";
  }
}

export function periodEndText(ent: EntitlementDoc | null | undefined): string | null {
  const date = asDate(ent?.currentPeriodEnd) ?? asDate(ent?.cycleEnd);
  if (!date) return null;
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function entitlementLabel(ent: EntitlementDoc | null | undefined): string {
  switch (ent?.state) {
    case "trial":
      return "Trial";
    case "trial_cancelled":
      return "Trial (cancelled)";
    case "paid":
      if (ent.plan === "quarterly") return "Premium · 3 Months";
      if (ent.plan === "yearly") return "Premium · Yearly";
      return "Premium · Monthly";
    case "paid_cancelled":
      return "Premium (cancelled)";
    case "past_due":
      return "Past due";
    case "expired":
      return "Expired";
    case "free":
    default:
      return "Free";
  }
}

const PREMIUM_ACCESS_STATES = new Set([
  "trial",
  "trial_cancelled",
  "paid",
  "paid_cancelled",
  "past_due",
]);

export function hasPremiumAccess(ent: EntitlementDoc | null | undefined): boolean {
  return Boolean(ent?.state && PREMIUM_ACCESS_STATES.has(ent.state));
}

/** Short label for the sidebar profile tab. */
export function sidebarPlanLabel(ent: EntitlementDoc | null | undefined): string {
  if (!ent || ent.state === "free") return "Free Plan";
  if (ent.state === "expired") return "Free Plan";
  return entitlementLabel(ent);
}
