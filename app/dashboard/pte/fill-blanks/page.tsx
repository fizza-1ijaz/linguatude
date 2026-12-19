import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "R&W Fill in the Blanks | Linguatude",
  description: "Practice R&W Fill in the Blanks with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="rw_fill_blanks"
      title="R&W Fill in the Blanks"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
