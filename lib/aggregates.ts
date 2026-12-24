import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { learnerExamIds } from "@/lib/exam-ids";

export type SkillEstimate = {
  low: number;
  high: number;
  itemsBasis?: number;
  source?: string;
};

export type LearnerAggregates = {
  estimates?: {
    overall?: SkillEstimate;
    listening?: SkillEstimate;
    reading?: SkillEstimate;
    writing?: SkillEstimate;
    speaking?: SkillEstimate;
  };
  typeMastery?: Record<string, { attempts: number; mastery?: number }>;
  activity?: Record<string, number>;
  streak?: {
    current?: number;
    longest?: number;
    lastStudyDay?: string;
  };
};

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function asEstimate(raw: unknown): SkillEstimate | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const low = asNumber((raw as { low?: unknown }).low);
  const high = asNumber((raw as { high?: unknown }).high);
  if (low == null || high == null) return undefined;
  const basis = asNumber((raw as { itemsBasis?: unknown }).itemsBasis);
  return {
    low,
    high,
    itemsBasis: basis == null ? undefined : basis,
    source:
      typeof (raw as { source?: unknown }).source === "string"
        ? (raw as { source: string }).source
        : undefined,
  };
}

export function parseAggregates(data: Record<string, unknown>): LearnerAggregates {
  const estimatesRaw = data.estimates;
  const estimates =
    typeof estimatesRaw === "object" && estimatesRaw !== null
      ? {
          overall: asEstimate((estimatesRaw as Record<string, unknown>).overall),
          listening: asEstimate(
            (estimatesRaw as Record<string, unknown>).listening,
          ),
          reading: asEstimate((estimatesRaw as Record<string, unknown>).reading),
          writing: asEstimate((estimatesRaw as Record<string, unknown>).writing),
          speaking: asEstimate(
            (estimatesRaw as Record<string, unknown>).speaking,
          ),
        }
      : undefined;

  return {
    estimates,
    typeMastery:
      typeof data.typeMastery === "object" && data.typeMastery !== null
        ? (data.typeMastery as LearnerAggregates["typeMastery"])
        : undefined,
    activity:
      typeof data.activity === "object" && data.activity !== null
        ? (data.activity as Record<string, number>)
        : undefined,
    streak:
      typeof data.streak === "object" && data.streak !== null
        ? {
            current: asNumber((data.streak as { current?: unknown }).current) ?? undefined,
            longest: asNumber((data.streak as { longest?: unknown }).longest) ?? undefined,
            lastStudyDay:
              typeof (data.streak as { lastStudyDay?: unknown }).lastStudyDay === "string"
                ? (data.streak as { lastStudyDay: string }).lastStudyDay
                : undefined,
          }
        : undefined,
  };
}

/** Only show a single number when evidence is strong enough (mobile rule). */
export function displayEstimate(
  est: SkillEstimate | null | undefined,
): number | null {
  if (!est) return null;
  if ((est.itemsBasis ?? 0) < 10) return null;
  if (est.low !== est.high) return null;
  return est.low;
}

function formatEstimateNumber(n: number, digits = 1): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(digits);
}

/** Mobile rule: a range until 10 items agree, otherwise one number. */
export function estimateLabel(
  est: SkillEstimate | null | undefined,
  digits = 1,
): string {
  if (!est) return "Not enough data";
  const thin = (est.itemsBasis ?? 0) < 10 || est.low !== est.high;
  if (thin) {
    return `${formatEstimateNumber(est.low, digits)}–${formatEstimateNumber(est.high, digits)}`;
  }
  return formatEstimateNumber(est.low, digits);
}

async function readAggregatesDoc(
  examId: string,
  uid: string,
): Promise<LearnerAggregates | null> {
  const snap = await getDoc(doc(db, "users", uid, "aggregates", examId));
  if (!snap.exists()) return null;
  return parseAggregates(snap.data() as Record<string, unknown>);
}

export async function getAggregates(
  examId: string,
  uid = auth.currentUser?.uid,
): Promise<LearnerAggregates | null> {
  if (!uid) return null;
  for (const id of learnerExamIds(examId)) {
    const agg = await readAggregatesDoc(id, uid);
    if (agg) return agg;
  }
  return null;
}

function completedAtMs(value: unknown): number {
  if (value && typeof value === "object" && "toMillis" in value) {
    const toMillis = (value as { toMillis?: () => number }).toMillis;
    if (typeof toMillis === "function") return toMillis.call(value);
  }
  return 0;
}

/** Overall estimate from aggregates, then the latest completed diagnostic. */
export async function getOverallLevelEstimate(
  examId: string,
  uid = auth.currentUser?.uid,
): Promise<SkillEstimate | null> {
  if (!uid) return null;
  const agg = await getAggregates(examId, uid);
  if (agg?.estimates?.overall) return agg.estimates.overall;
  const ids = new Set(learnerExamIds(examId));
  const snap = await getDocs(collection(db, "users", uid, "diagnostics"));
  let best: { at: number; estimate: SkillEstimate } | null = null;
  for (const row of snap.docs) {
    const data = row.data() as Record<string, unknown>;
    if (typeof data.examId !== "string" || !ids.has(data.examId)) continue;
    if (data.status !== "completed") continue;
    const result = data.result;
    if (typeof result !== "object" || result === null) continue;
    const estimate = asEstimate((result as { overall?: unknown }).overall);
    if (!estimate) continue;
    const at = completedAtMs(data.completedAt);
    if (!best || at >= best.at) best = { at, estimate };
  }
  return best?.estimate ?? null;
}

export function watchAggregates(
  examId: string,
  onNext: (agg: LearnerAggregates | null) => void,
  uid = auth.currentUser?.uid,
): Unsubscribe | null {
  if (!uid) {
    onNext(null);
    return null;
  }
  return onSnapshot(
    doc(db, "users", uid, "aggregates", examId),
    (snap) => {
      onNext(
        snap.exists()
          ? parseAggregates(snap.data() as Record<string, unknown>)
          : null,
      );
    },
    () => onNext(null),
  );
}
