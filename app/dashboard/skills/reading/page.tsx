import type { Metadata } from "next";
import { IeltsPracticeHub } from "@/app/components/dashboard/ielts-practice-hub";

export const metadata: Metadata = {
  title: "Reading practice | Linguatude",
  description: "IELTS reading question types with server marking.",
  robots: { index: false, follow: false },
};

export default function ReadingLessonPage() {
  return <IeltsPracticeHub skill="Reading" />;
}
