import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "MCQ Multiple Reading | Linguatude",
  description: "Practice MCQ Multiple Reading with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="mcq_multiple_r"
      title="MCQ Multiple Reading"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
