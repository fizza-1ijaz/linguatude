import type { Metadata } from "next";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";

export const metadata: Metadata = {
  title: "Writing practice | Linguatude",
  description: "Write a response and get AI feedback.",
  robots: { index: false, follow: false },
};

export default async function WritingTask1WritePage({
  searchParams,
}: {
  searchParams: Promise<{ task?: string }>;
}) {
  const { task } = await searchParams;
  const type = task === "writing_task2" ? "writing_task2" : "writing_task1";
  return (
    <LivePracticeScreen
      type={type}
      title={type === "writing_task2" ? "Writing Task 2" : "Writing Task 1"}
      examId="ielts_ac"
      backHref="/dashboard/writing"
    />
  );
}
