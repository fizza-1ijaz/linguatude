import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  serverTimestamp,
  getDoc,
} from "firebase/firestore";
import type { ExamChoice, StudyDayId } from "@/app/components/onboarding/onboarding-state";
import { auth, db } from "@/lib/firebase";
import { toExamId } from "@/lib/exam-ids";

const DAY_INDEX: Record<StudyDayId, number> = {
  mon: 0,
  tue: 1,
  wed: 2,
  thu: 3,
  fri: 4,
  sat: 5,
  sun: 6,
};

function uidOrNull(): string | null {
  return auth.currentUser?.uid ?? null;
}

async function saveWorkspace(
  examId: string,
  answers: Record<string, unknown>,
): Promise<void> {
  const uid = uidOrNull();
  if (!uid) return;
  await setDoc(
    doc(db, "users", uid, "workspaces", examId),
    { ...answers, updatedAt: serverTimestamp() },
    { merge: true },
  );
}

async function setActiveExam(examId: string): Promise<void> {
  const uid = uidOrNull();
  if (!uid) return;
  await updateDoc(doc(db, "users", uid), { activeExam: examId });
}

function fireAndForget(action: () => Promise<void>, label: string) {
  void action().catch((err) => {
    console.warn(`OnboardingAnswers.${label}:`, err);
  });
}

export function examChosen(exam: ExamChoice) {
  const examId = toExamId(exam);
  if (!examId) return;
  fireAndForget(async () => {
    await saveWorkspace(examId, {});
    await setActiveExam(examId);
    try {
      const { ensureEntitlement } = await import("@/lib/entitlements");
      await ensureEntitlement(examId);
    } catch (err) {
      console.warn("OnboardingAnswers.ensureEntitlement:", err);
    }
  }, "examChosen");
}

export function savePurpose(
  exam: ExamChoice,
  reason: string,
  other: string,
) {
  const examId = toExamId(exam);
  if (!examId) return;
  fireAndForget(
    () =>
      saveWorkspace(examId, {
        purpose: {
          reason,
          other: reason === "other" ? other.trim() : null,
        },
      }),
    "purpose",
  );
}

export function saveDailyMinutes(exam: ExamChoice, minutes: number) {
  const examId = toExamId(exam);
  if (!examId) return;
  fireAndForget(
    () => saveWorkspace(examId, { dailyMinutes: minutes }),
    "dailyMinutes",
  );
}

export function savePreviousScore(
  exam: ExamChoice,
  input: { hadPriorTest: boolean; scores?: Record<string, number> | null },
) {
  const examId = toExamId(exam);
  if (!examId) return;
  fireAndForget(
    () =>
      saveWorkspace(examId, {
        hadPriorTest: input.hadPriorTest,
        previousScore: input.hadPriorTest ? input.scores ?? null : null,
      }),
    "previousScore",
  );
}

export function saveTarget(
  exam: ExamChoice,
  input: {
    target: Record<string, number> | null;
    testDate: string | null;
  },
) {
  const examId = toExamId(exam);
  if (!examId) return;
  fireAndForget(
    () =>
      saveWorkspace(examId, {
        target: input.target,
        testDate: input.testDate ? new Date(input.testDate) : null,
      }),
    "target",
  );
}

export function saveStudyDays(exam: ExamChoice, days: StudyDayId[]) {
  const examId = toExamId(exam);
  if (!examId) return;
  const sorted = [...new Set(days.map((d) => DAY_INDEX[d]))].sort((a, b) => a - b);
  fireAndForget(
    () => saveWorkspace(examId, { studyDays: sorted }),
    "studyDays",
  );
}

export function saveFocus(exam: ExamChoice, preference: string) {
  const examId = toExamId(exam);
  if (!examId) return;
  fireAndForget(
    () => saveWorkspace(examId, { focusPreference: preference }),
    "focus",
  );
}

export function markWorkspaceOnboardingComplete(exam: ExamChoice) {
  void markWorkspaceOnboardingCompleteAsync(exam);
}

/** Same as mobile: workspace.onboardingComplete is the durable flag. */
export async function markWorkspaceOnboardingCompleteAsync(
  exam: ExamChoice,
): Promise<void> {
  const examId = toExamId(exam);
  if (!examId) return;
  await saveWorkspace(examId, { onboardingComplete: true });
}

const ONBOARDING_EXAMS = ["ielts_ac", "ielts_gt", "pte"] as const;

export type OnboardingStatus = "complete" | "incomplete" | "unknown";

async function workspaceComplete(uid: string, examId: string): Promise<boolean> {
  const snap = await getDoc(doc(db, "users", uid, "workspaces", examId));
  return snap.exists() && snap.data()?.onboardingComplete === true;
}

async function planExists(uid: string, examId: string): Promise<boolean> {
  const snap = await getDoc(doc(db, "users", uid, "plans", examId));
  return snap.exists();
}

/**
 * A learner has finished onboarding when any exam workspace says so, or when
 * a study plan already exists (the plan is created only after onboarding).
 * A failed read is "unknown", so a returning learner is not treated as new.
 */
export async function readOnboardingStatus(
  uid = auth.currentUser?.uid,
): Promise<OnboardingStatus> {
  if (!uid) return "incomplete";
  try {
    for (const examId of ONBOARDING_EXAMS) {
      if (await workspaceComplete(uid, examId)) return "complete";
    }
    const listed = await getDocs(collection(db, "users", uid, "workspaces"));
    for (const row of listed.docs) {
      if (row.data()?.onboardingComplete === true) return "complete";
    }
    for (const examId of ONBOARDING_EXAMS) {
      if (await planExists(uid, examId)) {
        try {
          await setDoc(
            doc(db, "users", uid, "workspaces", examId),
            { onboardingComplete: true, updatedAt: serverTimestamp() },
            { merge: true },
          );
        } catch {
          /* the plan is enough to let them into the dashboard */
        }
        return "complete";
      }
    }
    return "incomplete";
  } catch {
    return "unknown";
  }
}

/**
 * True when any exam workspace is marked complete (mobile + web source of truth).
 * A read failure is not treated as incomplete.
 */
export async function hasCompletedOnboardingWorkspace(
  uid = auth.currentUser?.uid,
): Promise<boolean> {
  return (await readOnboardingStatus(uid)) === "complete";
}

export async function switchActiveExam(exam: ExamChoice): Promise<void> {
  const examId = toExamId(exam);
  if (!examId) return;
  await setActiveExam(examId);
}

export async function readWorkspace(
  examId: string,
): Promise<Record<string, unknown> | null> {
  const uid = uidOrNull();
  if (!uid) return null;
  const snap = await getDoc(doc(db, "users", uid, "workspaces", examId));
  if (!snap.exists()) return null;
  return snap.data() as Record<string, unknown>;
}
