"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import {
  ProgressHeaderRight,
  ProgressPageHeader,
  ScoreTrack,
} from "@/app/components/dashboard/progress-shared";
import { useDashboardExam } from "@/app/components/dashboard/use-dashboard-exam";
import { useLearnerExamId } from "@/app/components/dashboard/use-learner-exam-id";
import {
  estimateLabel,
  getAggregates,
  getOverallLevelEstimate,
  type LearnerAggregates,
  type SkillEstimate,
} from "@/lib/aggregates";

const SKILL_META = [
  {
    key: "listening" as const,
    name: "Listening",
    color: "#7C3AED",
    iconBg: "bg-[#F3E8FF]",
    href: "/dashboard/progress/skills/writing?skill=listening",
    Icon: HeadphonesIcon,
  },
  {
    key: "reading" as const,
    name: "Reading",
    color: "#2563EB",
    iconBg: "bg-[#DBEAFE]",
    href: "/dashboard/progress/skills/writing?skill=reading",
    Icon: BookIcon,
  },
  {
    key: "writing" as const,
    name: "Writing",
    color: "#EA580C",
    iconBg: "bg-[#FFEDD5]",
    href: "/dashboard/progress/skills/writing?skill=writing",
    Icon: PenIcon,
  },
  {
    key: "speaking" as const,
    name: "Speaking",
    color: "#16A34A",
    iconBg: "bg-[#DCFCE7]",
    href: "/dashboard/progress/skills/writing?skill=speaking",
    Icon: MicIcon,
  },
] as const;

function trackScore(est: SkillEstimate | undefined): number {
  if (!est) return 0;
  if ((est.itemsBasis ?? 0) < 10 || est.low !== est.high) {
    return Math.round(((est.low + est.high) / 2) * 10);
  }
  return Math.round(est.low * 10);
}

function skillDisplay(est: SkillEstimate | undefined): string {
  return estimateLabel(est);
}

export function ProgressDashboard() {
  const exam = useDashboardExam();
  const examId = useLearnerExamId(exam);
  const [agg, setAgg] = useState<LearnerAggregates | null>(null);
  const [overall, setOverall] = useState<SkillEstimate | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const [data, level] = await Promise.all([
          getAggregates(examId),
          getOverallLevelEstimate(examId),
        ]);
        if (!cancelled) {
          setAgg(data);
          setOverall(level);
        }
      } catch {
        if (!cancelled) {
          setAgg(null);
          setOverall(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [examId]);

  const overallLabel = estimateLabel(overall);
  const itemsDone = Object.values(agg?.typeMastery ?? {}).reduce(
    (sum, t) => sum + (t.attempts ?? 0),
    0,
  );
  const mastered = Object.values(agg?.typeMastery ?? {}).filter(
    (t) => (t.mastery ?? 0) >= 0.8,
  ).length;
  const masteryTotal = Object.keys(agg?.typeMastery ?? {}).length;

  return (
    <DashboardShell
      title="Progress Dashboard"
      contentBgClassName="bg-white"
      mainClassName="flex px-4 sm:px-6 lg:px-[1cm] flex-1 flex-col py-5"
      headerRight={<ProgressHeaderRight />}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-10">
        <ProgressPageHeader
          title="Progress Dashboard"
          subtitle="See how you're progressing towards your target score."
        />

        {loading ? (
          <p className="text-sm text-[#64748B]">Loading progress…</p>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard
            iconBg="bg-[#F3E8FF]"
            iconColor="text-[#7C3AED]"
            Icon={TrendIcon}
            value={
              <span className="text-[#7C3AED] text-base sm:text-lg">
                {overallLabel}
              </span>
            }
            label="estimate"
            detail="Overall estimated score"
          />
          <StatCard
            iconBg="bg-[#DBEAFE]"
            iconColor="text-[#2563EB]"
            Icon={ItemsIcon}
            value={<span className="text-[#2563EB]">{itemsDone || "—"}</span>}
            label="items"
            detail="Completed / Scored"
          />
          <StatCard
            iconBg="bg-[#DCFCE7]"
            iconColor="text-[#16A34A]"
            Icon={MedalIcon}
            value={
              masteryTotal ? (
                <>
                  <span className="text-[#16A34A]">{mastered}</span>
                  <span className="text-[#94A3B8]">/{masteryTotal}</span>
                </>
              ) : (
                <span className="text-[#94A3B8]">—</span>
              )
            }
            label="mastered"
            detail="Practice mastered"
          />
        </div>

        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.12)] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[#141B2B]">Skill Progress</h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Your estimated score by skill area compared to your target.
              </p>
            </div>
            <p className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
              <span className="text-[#EF4444]" aria-hidden>
                ✓
              </span>
              Red tick = DHA Superior bar
            </p>
          </div>

          <div className="mt-5 divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
            {SKILL_META.map((s) => {
              const est = agg?.estimates?.[s.key];
              const label = skillDisplay(est);
              const score = trackScore(est);
              return (
                <Link
                  key={s.name}
                  href={s.href}
                  className="flex items-center gap-3 py-4 transition hover:bg-[#F8FAFC]/80 sm:gap-4"
                >
                  <div className="w-20 shrink-0 sm:w-28">
                    <span
                      className={`mb-2 flex size-10 items-center justify-center rounded-full ${s.iconBg}`}
                      style={{ color: s.color }}
                    >
                      <s.Icon />
                    </span>
                    <p className="text-xs font-bold text-[#64748B]">{s.name}</p>
                    <p
                      className={`font-bold ${
                        label === "Not enough data"
                          ? "text-xs text-[#94A3B8]"
                          : "text-lg"
                      }`}
                      style={
                        label === "Not enough data" ? undefined : { color: s.color }
                      }
                    >
                      {label}
                    </p>
                  </div>
                  <ScoreTrack score={score} color={s.color} />
                  <span className="shrink-0 text-[#CBD5E1]" aria-hidden>
                    ›
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/dashboard/progress/history"
            className="inline-flex h-10 items-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#2b5ce6] transition hover:bg-[#EEF2FF]"
          >
            Score History
          </Link>
          <Link
            href="/dashboard/progress/streak"
            className="inline-flex h-10 items-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#2b5ce6] transition hover:bg-[#EEF2FF]"
          >
            Streak &amp; Calendar
          </Link>
          <Link
            href="/dashboard/progress/plan"
            className="inline-flex h-10 items-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#2b5ce6] transition hover:bg-[#EEF2FF]"
          >
            Plan Review
          </Link>
        </div>

        <p className="inline-flex items-center justify-center gap-2 text-center text-xs text-[#94A3B8]">
          <InfoTiny />
          Scores are AI estimates based on your practice and may change as you improve.
        </p>
      </div>
    </DashboardShell>
  );
}

function StatCard({
  iconBg,
  iconColor,
  Icon,
  value,
  label,
  detail,
}: {
  iconBg: string;
  iconColor: string;
  Icon: () => ReactNode;
  value: ReactNode;
  label: string;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-full ${iconBg} ${iconColor}`}
        >
          <Icon />
        </span>
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <p className="text-2xl font-bold leading-none text-[#141B2B]">{value}</p>
            <span className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
              {label}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">{detail}</p>
        </div>
      </div>
    </div>
  );
}

function TrendIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <path
        d="M2.5 11.5 6 8l2.5 2.5 5-5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11 5.5h2.5V8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ItemsIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <path
        d="M3.5 4.5h9M3.5 8h9M3.5 11.5h6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MedalIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <circle cx="8" cy="9" r="3.2" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M5.5 2.5 8 4.2 10.5 2.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HeadphonesIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <path
        d="M3.5 9.5v-1a4.5 4.5 0 0 1 9 0v1"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M3.5 9.5v2a1 1 0 0 0 1 1H5v-4H4.5a1 1 0 0 0-1 1ZM12.5 9.5v2a1 1 0 0 1-1 1H11v-4h.5a1 1 0 0 1 1 1Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <path
        d="M3.5 3.5h4.2A2.3 2.3 0 0 1 10 5.8V13a2 2 0 0 0-1.8-1.1H3.5V3.5ZM12.5 3.5H8.3A2.3 2.3 0 0 0 6 5.8V13a2 2 0 0 1 1.8-1.1h4.7V3.5Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PenIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <path
        d="m3.5 12.5 1.2-4.2L11 2l3 3-6.3 6.3-4.2 1.2Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <rect
        x="5.5"
        y="2.5"
        width="5"
        height="7"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M3.8 8.2a4.2 4.2 0 0 0 8.4 0M8 12.5v1.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function InfoTiny() {
  return (
    <svg viewBox="0 0 12 12" className="size-3" fill="none" aria-hidden>
      <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M6 5.2V8.2M6 3.8v.2"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
