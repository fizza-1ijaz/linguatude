"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";
import { useDashboardExam } from "@/app/components/dashboard/use-dashboard-exam";
import { toDashboardExamId } from "@/lib/exam-ids";
import { IELTS_TASKS, PTE_TASKS } from "@/lib/practice-catalog";

export function IeltsSkillsHome() {
  return (
    <DashboardShell
      title="Practice"
      contentBgClassName="bg-white"
      mainClassName="flex flex-1 flex-col px-4 py-5 sm:px-6"
    >
      <div className="mx-auto grid w-full max-w-3xl gap-3 pb-10">
        {[
          ["/dashboard/skills/reading", "Reading", "Question types marked by the server."],
          ["/dashboard/skills/listening", "Listening", "Play the recording, then answer."],
          ["/dashboard/writing", "Writing", "Task 1 and Task 2 with AI feedback."],
          ["/dashboard/speak", "Speaking", "Record answers and get a scored result."],
          ["/dashboard/skills/vocabulary", "Vocabulary", "Review due words."],
        ].map(([href, title, about]) => (
          <Link
            key={href}
            href={href}
            className="rounded-2xl border border-[#E2E8F0] bg-white p-4"
          >
            <p className="text-sm font-bold text-[#141B2B]">{title}</p>
            <p className="mt-1 text-sm text-[#64748B]">{about}</p>
          </Link>
        ))}
      </div>
    </DashboardShell>
  );
}

export function IeltsPracticeHub({ skill }: { skill: "Reading" | "Listening" }) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-[#64748B]">Loading…</p>}>
      <HubInner skill={skill} />
    </Suspense>
  );
}

function HubInner({ skill }: { skill: "Reading" | "Listening" }) {
  const params = useSearchParams();
  const exam = useDashboardExam();
  const examId = toDashboardExamId(exam);
  const type = params.get("type");
  if (type) {
    return (
      <LivePracticeScreen
        type={type}
        examId={examId}
        backHref={
          skill === "Listening"
            ? "/dashboard/skills/listening"
            : "/dashboard/skills/reading"
        }
      />
    );
  }

  const source = examId === "pte" ? PTE_TASKS : IELTS_TASKS;
  const tasks = source.filter((t) =>
    skill === "Listening"
      ? t.type.includes("listening") || t.type.endsWith("_l") || t.type === "write_from_dictation" || t.type === "select_missing_word" || t.type === "highlight_incorrect_words" || t.type === "highlight_correct_summary" || t.type === "summarize_spoken_text"
      : t.type.includes("reading") || t.type === "rw_fill_blanks" || t.type === "reorder_paragraphs" || t.type.endsWith("_r"),
  );

  return (
    <DashboardShell
      title={`IELTS ${skill} practice`}
      contentBgClassName="bg-white"
      mainClassName="flex flex-1 flex-col px-4 py-5 sm:px-6"
    >
      <div className="mx-auto w-full max-w-3xl space-y-3 pb-10">
        <p className="text-sm leading-6 text-[#64748B]">
          Pick a question type. Each question is marked by the server, and you see the result afterwards.
        </p>
        {tasks.map((task) => (
          <Link
            key={task.type}
            href={task.href}
            className="block rounded-2xl border border-[#E2E8F0] bg-white p-4 transition hover:border-[#BFDBFE]"
          >
            <p className="text-sm font-bold text-[#141B2B]">{task.title}</p>
            <p className="mt-1 text-sm text-[#64748B]">{task.about}</p>
          </Link>
        ))}
      </div>
    </DashboardShell>
  );
}
