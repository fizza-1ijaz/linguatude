import type { ExamChoice } from "@/app/components/onboarding/onboarding-state";
import type { DashboardExam } from "@/app/components/dashboard/use-dashboard-exam";

/** App exam → Firestore exam id (matches mobile OnboardingAnswers.examId). */
export function toExamId(exam: ExamChoice): string | null {
  if (exam === "pte") return "pte";
  if (exam === "academic") return "ielts_ac";
  return null;
}

/** Dashboard toggle (`ielts` | `pte`) → Firestore exam id. */
export function toDashboardExamId(exam: DashboardExam): string {
  return exam === "pte" ? "pte" : "ielts_ac";
}

export function dashboardExamFromActive(
  active: string | null | undefined,
): DashboardExam | null {
  if (active === "pte") return "pte";
  if (active === "ielts_ac" || active === "ielts_gt") return "ielts";
  return null;
}

/** Preferred learner-doc ids. Academic is first; General Training is the older IELTS id. */
export function learnerExamIds(examId: string): string[] {
  if (examId === "ielts_gt") return ["ielts_gt", "ielts_ac"];
  if (examId === "ielts_ac") return ["ielts_ac", "ielts_gt"];
  return [examId];
}

export function fromExamId(examId: string): Exclude<ExamChoice, null | "ukvi"> {
  return examId === "pte" ? "pte" : "academic";
}
