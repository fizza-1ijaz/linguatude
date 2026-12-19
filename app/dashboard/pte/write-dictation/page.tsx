import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Write from Dictation | Linguatude",
  description: "Practice Write from Dictation with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="write_from_dictation"
      title="Write from Dictation"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
