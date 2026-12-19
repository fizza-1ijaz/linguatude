import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Repeat Sentence | Linguatude",
  description: "Practice Repeat Sentence with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="repeat_sentence"
      title="Repeat Sentence"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
