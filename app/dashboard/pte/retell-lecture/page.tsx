import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Re-tell Lecture | Linguatude",
  description: "Practice Re-tell Lecture with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="retell_lecture"
      title="Re-tell Lecture"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
