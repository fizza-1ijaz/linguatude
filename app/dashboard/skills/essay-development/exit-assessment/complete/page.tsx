import { redirect } from "next/navigation";

export default function ExitAssessmentCompletePage() {
  redirect("/dashboard/writing");
}
