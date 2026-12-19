import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Summarize Spoken Text | Linguatude",
  description: "Practice Summarize Spoken Text with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="summarize_spoken_text"
      title="Summarize Spoken Text"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
