import { doc, getDoc, onSnapshot, type Unsubscribe } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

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

function asEstimate(raw: unknown): SkillEstimate | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const low = (raw as { low?: unknown }).low;
  const high = (raw as { high?: unknown }).high;
  if (typeof low !== "number" || typeof high !== "number") return undefined;
  return {
    low,
    high,
    itemsBasis:
      typeof (raw as { itemsBasis?: unknown }).itemsBasis === "number"
        ? (raw as { itemsBasis: number }).itemsBasis
        : undefined,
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
        ? (data.streak as LearnerAggregates["streak"])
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

export async function getAggregates(
  examId: string,
  uid = auth.currentUser?.uid,
): Promise<LearnerAggregates | null> {
  if (!uid) return null;
  const snap = await getDoc(doc(db, "users", uid, "aggregates", examId));
  if (!snap.exists()) return null;
  return parseAggregates(snap.data() as Record<string, unknown>);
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
