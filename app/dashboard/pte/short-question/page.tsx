import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Answer Short Question | Linguatude",
  description: "Practice Answer Short Question with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="answer_short_question"
      title="Answer Short Question"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
