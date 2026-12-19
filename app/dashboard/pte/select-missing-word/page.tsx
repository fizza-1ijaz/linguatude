import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Select Missing Word | Linguatude",
  description: "Practice Select Missing Word with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="select_missing_word"
      title="Select Missing Word"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
