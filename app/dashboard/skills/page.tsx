import type { Metadata } from "next";
import { IeltsSkillsHome } from "@/app/components/dashboard/ielts-practice-hub";

export const metadata: Metadata = {
  title: "Practice | Linguatude",
  description: "Practice IELTS reading, listening, writing, and speaking.",
  robots: { index: false, follow: false },
};

export default function SkillsPage() {
  return <IeltsSkillsHome />;
}
