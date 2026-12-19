import type { Metadata } from "next";
import { IeltsPracticeHub } from "@/app/components/dashboard/ielts-practice-hub";

export const metadata: Metadata = {
  title: "Listening practice | Linguatude",
  description: "Listening question types with real audio and server marking.",
  robots: { index: false, follow: false },
};

export default function ListeningLessonPage() {
  return <IeltsPracticeHub skill="Listening" />;
}
