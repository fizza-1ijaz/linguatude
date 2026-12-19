"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import {
  LivePracticeScreen,
  ScoreCard,
} from "@/app/components/dashboard/live-practice-screen";
import { useDashboardExam } from "@/app/components/dashboard/use-dashboard-exam";
import type { AttemptDoc } from "@/lib/attempts";

function sequenceFor(exam: string, part: string | null): string[] {
  if (exam === "pte") {
    return [
      "read_aloud",
      "repeat_sentence",
      "describe_image",
      "retell_lecture",
      "answer_short_question",
    ];
  }
  if (part === "part1") return ["speaking_part1"];
  if (part === "part2") return ["speaking_part2"];
  if (part === "part3") return ["speaking_part3"];
  return ["speaking_part1", "speaking_part2", "speaking_part3"];
}

export function SpeakExamLive() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-[#64748B]">Loading exam…</p>}>
      <Inner />
    </Suspense>
  );
}

function Inner() {
  const params = useSearchParams();
  const exam = useDashboardExam();
  const types = useMemo(
    () => sequenceFor(exam, params.get("part")),
    [exam, params],
  );
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState<AttemptDoc[]>([]);
  const examId = exam === "pte" ? "pte" : "ielts_ac";

  if (index >= types.length) {
    return (
      <DashboardShell title="Speaking exam results" contentBgClassName="bg-white">
        <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6">
          <p className="text-sm text-[#475569]">
            Feedback is shown after the selected parts are complete.
          </p>
          {done.map((attempt, i) => (
            <div key={attempt.itemId + i} className="space-y-2">
              <p className="text-sm font-bold text-[#141B2B]">
                {types[i]?.replace(/_/g, " ") ?? "Part"}
              </p>
              {attempt.scores ? (
                <ScoreCard scores={attempt.scores} status={attempt.status} />
              ) : (
                <p className="text-sm text-[#64748B]">This part was not scored.</p>
              )}
            </div>
          ))}
          <Link href="/dashboard/speak" className="text-sm font-semibold text-[#2b5ce6]">
            Back to Speaking
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const last = index === types.length - 1;
  return (
    <LivePracticeScreen
      key={`${types[index]}-${index}`}
      type={types[index]}
      title={`Speaking exam · ${index + 1} of ${types.length}`}
      backHref="/dashboard/speak/exam"
      examId={examId}
      mode="exam"
      hideScore={!last}
      continueLabel={last ? "See results" : "Next part"}
      onFinished={(attempt) => {
        setDone((prev) => [...prev, attempt]);
        setIndex((n) => n + 1);
      }}
    />
  );
}
