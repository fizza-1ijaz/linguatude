"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { LivePracticeScreen } from "@/app/components/dashboard/live-practice-screen";
import { useDashboardExam } from "@/app/components/dashboard/use-dashboard-exam";

export function SpeakSessionLive() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-[#64748B]">Loading…</p>}>
      <Inner />
    </Suspense>
  );
}

function Inner() {
  const params = useSearchParams();
  const exam = useDashboardExam();
  const fallback = exam === "pte" ? "read_aloud" : "speaking_part1";
  const requested = params.get("type");
  const type =
    exam === "pte"
      ? requested && requested !== "speaking_part1"
        ? requested
        : fallback
      : requested || fallback;
  return (
    <LivePracticeScreen
      type={type}
      backHref="/dashboard/speak"
      examId={exam === "pte" ? "pte" : "ielts_ac"}
    />
  );
}
