import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Essay | Linguatude",
  description: "Practice Essay with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="essay"
      title="Essay"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
