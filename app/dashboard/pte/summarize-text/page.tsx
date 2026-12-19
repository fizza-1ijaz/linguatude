import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Summarize Written Text | Linguatude",
  description: "Practice Summarize Written Text with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="summarize_written_text"
      title="Summarize Written Text"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
