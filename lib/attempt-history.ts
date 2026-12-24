import { collection, getDocs, query, where } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { learnerExamIds } from "@/lib/exam-ids";
import { kindForType } from "@/lib/practice-catalog";

export type HistoryAttempt = {
  id: string;
  examId: string;
  itemId: string;
  type: string | null;
  mode: string;
  status: string;
  preview: string;
  score: number | null;
  maxScore: number | null;
  improvement: string | null;
  createdAt: Date | null;
};

export function typeFromItemId(itemId: string): string | null {
  let id = itemId.replace(/^diag_/, "");
  id = id.replace(/^(pte|ielts_ac|ielts_gt)_/, "");
  id = id.replace(/_[0-9a-f]{6,}$/i, "");
  if (!/^[a-z][a-z0-9_]*[a-z0-9]$/.test(id) || id.length > 40) return null;
  return id;
}

function asDate(value: unknown): Date | null {
  if (value && typeof value === "object" && "toDate" in value) {
    const toDate = (value as { toDate?: () => Date }).toDate;
    if (typeof toDate === "function") return toDate.call(value);
  }
  return null;
}

function scoreOf(scores: Record<string, unknown>): {
  score: number | null;
  maxScore: number | null;
} {
  const score =
    typeof scores.overall === "number"
      ? scores.overall
      : typeof scores.score === "number"
        ? scores.score
        : null;
  const maxScore = typeof scores.maxScore === "number" ? scores.maxScore : null;
  return { score, maxScore };
}

export async function listScoredAttempts(
  examId: string,
  uid = auth.currentUser?.uid,
): Promise<HistoryAttempt[]> {
  if (!uid) return [];
  const snap = await getDocs(
    query(collection(db, "attempts"), where("uid", "==", uid)),
  );
  const rows: HistoryAttempt[] = [];
  for (const docSnap of snap.docs) {
    const data = docSnap.data();
    if (
      typeof data.examId !== "string" ||
      !learnerExamIds(examId).includes(data.examId) ||
      data.status !== "scored"
    ) {
      continue;
    }
    const scores =
      typeof data.scores === "object" && data.scores !== null
        ? (data.scores as Record<string, unknown>)
        : {};
    const response =
      typeof data.response === "object" && data.response !== null
        ? (data.response as Record<string, unknown>)
        : {};
    const { score, maxScore } = scoreOf(scores);
    const improvement =
      Array.isArray(scores.improvements) && typeof scores.improvements[0] === "string"
        ? scores.improvements[0]
        : typeof scores.explanation === "string"
          ? scores.explanation
          : null;
    rows.push({
      id: docSnap.id,
      examId: String(data.examId ?? ""),
      itemId: String(data.itemId ?? ""),
      type: typeFromItemId(String(data.itemId ?? "")),
      mode: String(data.mode ?? "practice"),
      status: String(data.status ?? ""),
      preview: typeof response.text === "string" ? response.text.trim() : "",
      score,
      maxScore,
      improvement,
      createdAt: asDate(data.createdAt),
    });
  }
  rows.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  return rows;
}

export function isWritingAttempt(row: HistoryAttempt): boolean {
  if (row.preview) return true;
  return row.type ? kindForType(row.type) === "writing" : false;
}

export function isSpeakingAttempt(row: HistoryAttempt): boolean {
  return row.type ? kindForType(row.type) === "speaking" : false;
}
