import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { learnerExamIds } from "@/lib/exam-ids";
import { callRebuildPlan } from "@/lib/functions-learning";

export type StudyPlanInfo = {
  mode?: string;
  dailyMinutes?: number | null;
  studyDays?: number[] | null;
  focusPreference?: string | null;
  targetOverall?: number | null;
  testDate?: Date | null;
  todayQueue?: unknown[];
  queueDate?: string | null;
  queueMinutes?: number | null;
  restDay?: boolean;
  pace?: string | null;
};

function asPositiveMinutes(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Plan minutes first, then the minutes saved on the onboarding workspace. */
export async function getDailyGoalMinutes(
  examId: string,
  uid = auth.currentUser?.uid,
): Promise<number | null> {
  if (!uid) return null;
  for (const id of learnerExamIds(examId)) {
    const plan = await readStudyPlan(id, uid);
    if (plan?.dailyMinutes) return plan.dailyMinutes;
    const snap = await getDoc(doc(db, "users", uid, "workspaces", id));
    const minutes = snap.exists()
      ? asPositiveMinutes(snap.data()?.dailyMinutes)
      : null;
    if (minutes) return minutes;
  }
  return null;
}

async function readStudyPlan(
  examId: string,
  uid: string,
): Promise<StudyPlanInfo | null> {
  const snap = await getDoc(doc(db, "users", uid, "plans", examId));
  if (!snap.exists()) return null;
  const data = snap.data();
  const target = data.target;
  const date = data.testDate;
  return {
    mode: typeof data.mode === "string" ? data.mode : undefined,
    dailyMinutes: asPositiveMinutes(data.dailyMinutes),
    studyDays: Array.isArray(data.studyDays)
      ? data.studyDays.filter((d): d is number => typeof d === "number")
      : null,
    focusPreference:
      typeof data.focusPreference === "string" ? data.focusPreference : null,
    targetOverall:
      typeof target === "object" &&
      target !== null &&
      typeof (target as { overall?: unknown }).overall === "number"
        ? (target as { overall: number }).overall
        : null,
    testDate:
      date && typeof date.toDate === "function" ? date.toDate() : null,
    todayQueue: Array.isArray(data.todayQueue) ? data.todayQueue : undefined,
    queueDate: typeof data.queueDate === "string" ? data.queueDate : null,
    queueMinutes:
      typeof data.queueMinutes === "number" ? data.queueMinutes : null,
    restDay: Boolean(data.restDay),
    pace: typeof data.pace === "string" ? data.pace : null,
  };
}

export async function getStudyPlan(
  examId: string,
  uid = auth.currentUser?.uid,
): Promise<StudyPlanInfo | null> {
  if (!uid) return null;
  for (const id of learnerExamIds(examId)) {
    const plan = await readStudyPlan(id, uid);
    if (plan) return plan;
  }
  return null;
}

/** Writes client-editable settings then asks the server to rebuild. */
export async function savePlanSettings(input: {
  examId: string;
  dailyMinutes: number;
  studyDays: number[];
  focus: string;
}): Promise<Record<string, unknown>> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("You must be signed in.");
  const days = [...input.studyDays].sort((a, b) => a - b);
  await updateDoc(doc(db, "users", uid, "plans", input.examId), {
    dailyMinutes: input.dailyMinutes,
    studyDays: days,
    focusPreference: input.focus,
  });
  return callRebuildPlan(input.examId);
}
