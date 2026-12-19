import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Describe Image | Linguatude",
  description: "Practice Describe Image with real questions and server marking.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <LivePracticeScreen
      type="describe_image"
      title="Describe Image"
      examId="pte"
      backHref="/dashboard/pte"
    />
  );
}
