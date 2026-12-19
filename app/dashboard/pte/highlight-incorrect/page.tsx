import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Highlight Incorrect Words | Linguatude",
  description: "Practice Highlight Incorrect Words with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="highlight_incorrect_words"
      title="Highlight Incorrect Words"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
