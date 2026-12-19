import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Listening Fill in the Blanks | Linguatude",
  description: "Practice Listening Fill in the Blanks with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="listening_fill_blanks"
      title="Listening Fill in the Blanks"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
