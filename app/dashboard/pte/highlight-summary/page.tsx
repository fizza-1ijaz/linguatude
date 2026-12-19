import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Highlight Correct Summary | Linguatude",
  description: "Practice Highlight Correct Summary with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="highlight_correct_summary"
      title="Highlight Correct Summary"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
