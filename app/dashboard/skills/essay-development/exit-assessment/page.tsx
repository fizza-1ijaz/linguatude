import { redirect } from "next/navigation";

export default function ExitAssessmentPage() {
  redirect("/dashboard/writing");
}
