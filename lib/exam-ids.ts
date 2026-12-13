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

export function fromExamId(examId: string): Exclude<ExamChoice, null | "ukvi"> {
  return examId === "pte" ? "pte" : "academic";
}
