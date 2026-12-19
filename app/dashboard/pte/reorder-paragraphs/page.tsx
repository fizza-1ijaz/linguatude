import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Re-order Paragraphs | Linguatude",
  description: "Practice Re-order Paragraphs with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="reorder_paragraphs"
      title="Re-order Paragraphs"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
