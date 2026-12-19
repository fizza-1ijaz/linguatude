import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "MCQ Single Reading | Linguatude",
  description: "Practice MCQ Single Reading with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="mcq_single_r"
      title="MCQ Single Reading"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
