import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Read Aloud | Linguatude",
  description: "Practice Read Aloud with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="read_aloud"
      title="Read Aloud"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
