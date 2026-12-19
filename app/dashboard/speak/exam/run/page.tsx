import type { Metadata } from "next";
import { SpeakExamLive } from "@/app/components/dashboard/speak-exam-live";

export const metadata: Metadata = {
  title: "Speaking exam | Linguatude",
  robots: { index: false, follow: false },
};

export default function SpeakExamRunPage() {
  return <SpeakExamLive />;
}
