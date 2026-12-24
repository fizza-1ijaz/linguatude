import { doc, getDoc } from "firebase/firestore";
import type { DashboardExam } from "@/app/components/dashboard/use-dashboard-exam";
import { auth, db } from "@/lib/firebase";
import {
  dashboardExamFromActive,
  toDashboardExamId,
} from "@/lib/exam-ids";
import { getUserProfile } from "@/lib/user-profile";

async function docExists(
  uid: string,
  collectionName: "workspaces" | "plans" | "aggregates",
  examId: string,
): Promise<boolean> {
  const snap = await getDoc(doc(db, "users", uid, collectionName, examId));
  return snap.exists();
}

/** Firestore exam id for this learner's plan, workspace, and aggregates. */
export async function resolveLearnerExamId(
  exam: DashboardExam,
  uid = auth.currentUser?.uid,
): Promise<string> {
  const fallback = toDashboardExamId(exam);
  if (!uid || exam === "pte") return fallback;
  try {
    const profile = await getUserProfile(uid);
    if (profile?.activeExam === "ielts_gt" || profile?.activeExam === "ielts_ac") {
      return profile.activeExam;
    }
  } catch {
    /* look at stored learner docs */
  }
  for (const examId of ["ielts_ac", "ielts_gt"] as const) {
    if (
      (await docExists(uid, "workspaces", examId)) ||
      (await docExists(uid, "plans", examId)) ||
      (await docExists(uid, "aggregates", examId))
    ) {
      return examId;
    }
  }
  return fallback;
}

export async function resolveDashboardExam(
  uid = auth.currentUser?.uid,
): Promise<DashboardExam | null> {
  if (!uid) return null;
  try {
    const profile = await getUserProfile(uid);
    const fromProfile = dashboardExamFromActive(profile?.activeExam);
    if (fromProfile) return fromProfile;
  } catch {
    /* look at stored learner docs */
  }
  for (const examId of ["pte", "ielts_ac", "ielts_gt"] as const) {
    if (
      (await docExists(uid, "workspaces", examId)) ||
      (await docExists(uid, "plans", examId))
    ) {
      return examId === "pte" ? "pte" : "ielts";
    }
  }
  return null;
}
