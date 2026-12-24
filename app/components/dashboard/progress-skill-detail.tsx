"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import {
  BackToProgress,
  InfoBanner,
  ProgressHeaderRight,
  ProgressPageHeader,
  PteBadge,
  ScoreTrack,
} from "@/app/components/dashboard/progress-shared";
import { useDashboardExam } from "@/app/components/dashboard/use-dashboard-exam";
import { useLearnerExamId } from "@/app/components/dashboard/use-learner-exam-id";
import { estimateLabel, getAggregates, type SkillEstimate } from "@/lib/aggregates";
import { getStudyPlan } from "@/lib/plan";

const TRAITS = [
  {
    name: "Content",
    score: 72,
    color: "#16A34A",
    iconBg: "bg-[#DCFCE7]",
    Icon: ContentIcon,
  },
  {
    name: "Development",
    score: 50,
    color: "#EA580C",
    iconBg: "bg-[#FFEDD5]",
    Icon: BlocksIcon,
  },
  {
    name: "Grammar",
    score: 68,
    color: "#2563EB",
    iconBg: "bg-[#DBEAFE]",
    Icon: AaIcon,
  },
  {
    name: "Vocabulary",
    score: 66,
    color: "#7C3AED",
    iconBg: "bg-[#F3E8FF]",
    Icon: BookIcon,
  },
] as const;

const SKILLS = ["listening", "reading", "writing", "speaking"] as const;
type SkillKey = (typeof SKILLS)[number];

function skillFromParam(value: string | null): SkillKey {
  return SKILLS.includes(value as SkillKey) ? (value as SkillKey) : "writing";
}

export function ProgressSkillDetailWriting() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-[#64748B]">Loading skill detail…</p>}>
      <SkillDetailInner />
    </Suspense>
  );
}

function SkillDetailInner() {
  const params = useSearchParams();
  const skill = skillFromParam(params.get("skill"));
  const exam = useDashboardExam();
  const examId = useLearnerExamId(exam);
  const [estimate, setEstimate] = useState<SkillEstimate | undefined>();
  const [target, setTarget] = useState<number | null>(null);
  const label = estimateLabel(estimate);
  const title = skill[0].toUpperCase() + skill.slice(1);
  const track = estimate
    ? Math.round(((estimate.low + estimate.high) / 2) * (exam === "pte" ? 1 : 10))
    : 0;

  useEffect(() => {
    void getAggregates(examId).then((agg) => setEstimate(agg?.estimates?.[skill]));
    void getStudyPlan(examId).then((plan) => setTarget(plan?.targetOverall ?? null));
  }, [examId, skill]);

  return (
    <DashboardShell
      title={`Skill Detail — ${title}`}
      contentBgClassName="bg-white"
      mainClassName="flex px-4 sm:px-6 lg:px-[1cm] flex-1 flex-col py-5"
      headerLeft={<BackToProgress />}
      headerRight={
        <div className="flex items-center gap-2.5">
          <ProgressHeaderRight />
          <PteBadge className="hidden sm:inline-flex" />
        </div>
      }
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-10">
        <ProgressPageHeader
          title={`Skill Detail — ${title}`}
          subtitle={`See how you're performing in ${title} and where to focus next.`}
          badge={false}
        />

        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex size-12 items-center justify-center rounded-full bg-[#FFEDD5] text-[#EA580C]">
              <PenIcon />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-[#141B2B] sm:text-xl">
                {title} <span className="text-[#EA580C]">{label}</span>
                <span className="mx-2 text-[#94A3B8]">→</span>
                target <span className="text-[#141B2B]">{target ?? "Not set"}</span>
              </p>
              <p className="mt-0.5 text-sm text-[#64748B]">
                Your current estimated score and target
              </p>
            </div>
          </div>
          <div className="mt-5">
            <ScoreTrack
              score={track}
              color="#EA580C"
              ticks={exam === "pte" ? [10, 45, 65, 90] : [0, 4, 6, 9]}
              target={target ?? track}
            />
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.85fr)]">
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-[#141B2B]">{title} estimate</h3>
            <p className="mt-1 text-sm text-[#64748B]">
              This is the same skill estimate the mobile app shows from your scored practice.
              Trait scores appear only when the server has enough evidence.
            </p>
            <p className="mt-5 text-3xl font-bold text-[#141B2B]">{label}</p>
          </section>

          <aside className="rounded-2xl border border-[#FED7AA] bg-[#FFFBF5] p-5 shadow-sm sm:p-6">
            <p className="inline-flex items-center gap-2 text-sm font-bold text-[#EA580C]">
              <EyeIcon />
              Practise this skill
            </p>
            <p className="mt-3 text-sm leading-6 text-[#64748B]">
              Open a real practice task. Your estimate updates after the server scores the attempt.
            </p>
            <Link
              href={exam === "pte" ? "/dashboard/pte" : skill === "writing" ? "/dashboard/writing" : skill === "speaking" ? "/dashboard/speak" : `/dashboard/skills/${skill === "listening" ? "listening" : "reading"}`}
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-1 rounded-xl bg-[#2b5ce6] text-sm font-semibold text-white transition hover:bg-[#244FE6]"
            >
              Practise {title} ›
            </Link>
            <Link
              href="/dashboard/skills"
              className="mt-3 inline-flex w-full items-center justify-center text-sm font-semibold text-[#2b5ce6] transition hover:underline"
            >
              View recommended practice ›
            </Link>
          </aside>
        </div>

        <InfoBanner title="About these scores">
          Scores are AI estimates based on your practice and may change as you improve.
          They are not official PTE scores.
        </InfoBanner>
      </div>
    </DashboardShell>
  );
}

function PenIcon() {
  return (
    <svg viewBox="0 0 18 18" className="size-5" fill="none" aria-hidden>
      <path d="m11.5 3.5 3 3L7 14H4v-3l7.5-7.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function ContentIcon() {
  return (
    <svg viewBox="0 0 18 18" className="size-4.5" fill="none" aria-hidden>
      <path d="M5 3.5h6.5L14 6.5V14a1.2 1.2 0 0 1-1.2 1.2H5A1.2 1.2 0 0 1 3.8 14V4.7A1.2 1.2 0 0 1 5 3.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M11.5 3.7V6.5H14M6.5 9.5h5M6.5 12h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function BlocksIcon() {
  return (
    <svg viewBox="0 0 18 18" className="size-4.5" fill="none" aria-hidden>
      <rect x="3.5" y="10.5" width="4.5" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.4" />
      <rect x="7" y="6" width="4.5" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.4" />
      <rect x="10.5" y="3.5" width="4" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function AaIcon() {
  return (
    <svg viewBox="0 0 18 18" className="size-4.5" fill="none" aria-hidden>
      <path d="M5 13 8.2 5h1.6L13 13M6.2 10.5h5.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg viewBox="0 0 18 18" className="size-4.5" fill="none" aria-hidden>
      <path d="M4 4.5h5v9H5.2A1.2 1.2 0 0 0 4 14.7V4.5Zm5.5 0H15v9h-3.8a1.2 1.2 0 0 0-1.2 1.2V4.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <path d="M1.5 8s2.5-4.5 6.5-4.5S14.5 8 14.5 8s-2.5 4.5-6.5 4.5S1.5 8 1.5 8Z" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="8" cy="8" r="1.8" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

function BulbIcon() {
  return (
    <svg viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0" fill="none" aria-hidden>
      <path d="M5.2 6.5a2.8 2.8 0 1 1 3.8 2.6V10a.7.7 0 0 1-.7.7H6.7A.7.7 0 0 1 6 10V9.1A2.8 2.8 0 0 1 5.2 6.5Z" stroke="currentColor" strokeWidth="1.3" />
      <path d="M6.8 12.5h2.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
