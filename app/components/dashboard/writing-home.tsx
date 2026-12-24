"use client";

import { NotificationBellButton } from "@/app/components/dashboard/notification-bell-button";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import {
  overallEstimatedLabel,
  useDashboardExam,
} from "@/app/components/dashboard/use-dashboard-exam";
import { estimateLabel, getAggregates } from "@/lib/aggregates";
import {
  isWritingAttempt,
  listScoredAttempts,
  type HistoryAttempt,
} from "@/lib/attempt-history";
import { remainingAi, watchEntitlement } from "@/lib/entitlements";
import { useLearnerExamId } from "@/app/components/dashboard/use-learner-exam-id";
import { taskForType } from "@/lib/practice-catalog";

const TASKS = [
  {
    href: "/dashboard/writing/task1/write?task=writing_task1",
    title: "Task 1 — Academic",
    description: "Describe charts, graphs, maps or processes",
    words: "150+ words",
    time: "20 minutes",
    iconBg: "bg-[#DBEAFE]",
    iconColor: "text-[#2b5ce6]",
    badgeBg: "bg-[#EFF6FF]",
    badgeText: "text-[#1D4ED8]",
    arrowBg: "bg-[#DBEAFE]",
    arrowText: "text-[#2b5ce6]",
    Icon: ChartTaskIcon,
  },
  {
    href: "/dashboard/writing/task1/write?task=writing_task2",
    title: "Task 2 — Essay",
    description: "Argue, discuss or evaluate a topic in depth",
    words: "250+ words",
    time: "30 minutes",
    iconBg: "bg-[#F3E8FF]",
    iconColor: "text-[#7C3AED]",
    badgeBg: "bg-[#F5F3FF]",
    badgeText: "text-[#6D28D9]",
    arrowBg: "bg-[#F3E8FF]",
    arrowText: "text-[#7C3AED]",
    Icon: DocTaskIcon,
  },
  {
    href: "/dashboard/pte/summarize-text",
    title: "Summarize Written Text",
    description: "Write one sentence of 5–75 words",
    words: "5–75 words",
    time: "10 minutes",
    iconBg: "bg-[#DBEAFE]",
    iconColor: "text-[#2b5ce6]",
    badgeBg: "bg-[#EFF6FF]",
    badgeText: "text-[#1D4ED8]",
    arrowBg: "bg-[#DBEAFE]",
    arrowText: "text-[#2b5ce6]",
    Icon: ChartTaskIcon,
  },
  {
    href: "/dashboard/pte/essay",
    title: "PTE Essay",
    description: "Write a 200–300 word essay",
    words: "200–300 words",
    time: "20 minutes",
    iconBg: "bg-[#F3E8FF]",
    iconColor: "text-[#7C3AED]",
    badgeBg: "bg-[#F5F3FF]",
    badgeText: "text-[#6D28D9]",
    arrowBg: "bg-[#F3E8FF]",
    arrowText: "text-[#7C3AED]",
    Icon: DocTaskIcon,
  },
  {
    href: "/dashboard/pte/summarize-spoken",
    title: "Summarize Spoken Text",
    description: "Write a 50–70 word summary of a lecture",
    words: "50–70 words",
    time: "10 minutes",
    iconBg: "bg-[#DCFCE7]",
    iconColor: "text-[#16A34A]",
    badgeBg: "bg-[#F0FDF4]",
    badgeText: "text-[#15803D]",
    arrowBg: "bg-[#DCFCE7]",
    arrowText: "text-[#16A34A]",
    Icon: MailTaskIcon,
  },
] as const;

export function WritingHome() {
  const exam = useDashboardExam();
  const examId = useLearnerExamId(exam);
  const [estimate, setEstimate] = useState("Not enough data");
  const [recent, setRecent] = useState<HistoryAttempt[]>([]);
  const [writingCount, setWritingCount] = useState(0);
  const [aiLeft, setAiLeft] = useState<number | null>(null);
  const [aiAllowance, setAiAllowance] = useState<number | null>(null);
  const tasks = TASKS.filter((task) =>
    exam === "pte" ? task.href.startsWith("/dashboard/pte") : !task.href.startsWith("/dashboard/pte"),
  );

  useEffect(() => {
    let cancelled = false;
    void getAggregates(examId).then((agg) => {
      if (!cancelled) setEstimate(estimateLabel(agg?.estimates?.writing));
    });
    void listScoredAttempts(examId).then((rows) => {
      if (cancelled) return;
      const writing = rows.filter(isWritingAttempt);
      setWritingCount(writing.length);
      setRecent(writing.slice(0, 5));
    });
    const unsub = watchEntitlement(examId, (ent) => {
      setAiLeft(remainingAi(ent));
      setAiAllowance(typeof ent?.aiAllowance === "number" ? ent.aiAllowance : null);
    });
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, [examId]);

  return (
    <DashboardShell
      title="Writing"
      contentBgClassName="bg-white"
      headerRight={
        <NotificationBellButton />
      }
    >
      <div className="mx-auto max-w-6xl space-y-5 pb-8 lg:space-y-6">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17.5rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_19rem]">
          <section className="min-w-0">
            <h2 className="text-base font-bold text-[#141B2B] sm:text-lg">
              Choose a writing task
            </h2>
            <ul className="mt-3 space-y-3">
              {tasks.map((task) => {
                const Icon = task.Icon;
                return (
                  <li key={task.title}>
                    <Link
                      href={task.href}
                      className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_4px_14px_-10px_rgba(15,23,42,0.18)] transition hover:border-[#BFDBFE] sm:gap-4 sm:p-5"
                    >
                      <span
                        className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${task.iconBg} ${task.iconColor}`}
                      >
                        <Icon />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#141B2B] sm:text-base">
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-sm text-[#64748B]">
                          {task.description}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${task.badgeBg} ${task.badgeText}`}
                          >
                            {task.words}
                          </span>
                          <span className="text-[#CBD5E1]" aria-hidden>
                            ·
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${task.badgeBg} ${task.badgeText}`}
                          >
                            {task.time}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`flex size-10 shrink-0 items-center justify-center rounded-full ${task.arrowBg} ${task.arrowText}`}
                      >
                        <ArrowRightIcon />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-[#94A3B8]">
              <InfoTiny />
              {aiLeft == null
                ? "AI attempt allowance loads with your plan"
                : `${aiLeft} of ${aiAllowance ?? aiLeft} AI attempts remaining this month`}
            </p>
          </section>

          <aside>
            <h2 className="text-base font-bold text-[#141B2B] sm:text-lg">
              Your writing snapshot
            </h2>
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#DBEAFE] text-[#2b5ce6]">
                  <ChartTaskIcon />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#64748B]">
                    Writing estimate
                  </p>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <p className="text-2xl font-bold tabular-nums text-[#2b5ce6]">
                      {estimate}
                    </p>
                    <p className="text-[0.6875rem] text-[#94A3B8]">
                      Estimated by Linguatude
                      {exam === "pte" ? " · Score" : " · Band"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#F3E8FF] text-[#7C3AED]">
                  <CalendarSnapIcon />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#64748B]">
                    Last submission
                  </p>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <p className="text-lg font-bold text-[#141B2B]">
                      {recent[0]?.createdAt
                        ? recent[0].createdAt.toLocaleDateString(undefined, {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "No submissions yet"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#DCFCE7] text-[#16A34A]">
                  <DocTaskIcon />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#64748B]">
                    Total submissions
                  </p>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <p className="text-2xl font-bold tabular-nums text-[#16A34A]">
                      {writingCount}
                    </p>
                    <p className="text-[0.6875rem] text-[#94A3B8]">essays</p>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#141B2B] sm:text-lg">
              Recent submissions
            </h2>
            <Link
              href="/dashboard/writing"
              className="text-sm font-semibold text-[#2b5ce6] transition hover:underline"
            >
              View all →
            </Link>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
            <ul className="divide-y divide-[#F1F5F9]">
              {recent.length === 0 ? (
                <li className="px-4 py-5 text-sm text-[#64748B]">
                  No scored writing submissions yet.
                </li>
              ) : null}
              {recent.map((row) => {
                const title = row.type ? taskForType(row.type)?.title ?? row.type : "Writing";
                return (
                  <li key={row.id}>
                    <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#DBEAFE] text-[#2b5ce6]">
                        <DocTaskIcon />
                      </span>
                      <div className="min-w-0 sm:w-44 lg:w-52">
                        <p className="text-sm font-bold text-[#141B2B]">{title}</p>
                        <p className="mt-0.5 truncate text-sm text-[#94A3B8]">
                          {row.preview || "Scored response"}
                        </p>
                      </div>
                      <p className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] sm:w-40">
                        <CalendarTiny />
                        {row.createdAt
                          ? row.createdAt.toLocaleString(undefined, {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </p>
                      <div className="sm:w-28">
                        <p className="text-[0.6875rem] text-[#94A3B8]">
                          {overallEstimatedLabel(exam)}
                        </p>
                        <p className="mt-0.5 text-xl font-bold tabular-nums text-[#2b5ce6]">
                          {row.score == null ? "—" : row.score}
                        </p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[0.6875rem] text-[#94A3B8]">
                          Top improvement
                        </p>
                        <p className="mt-0.5 text-sm leading-5 text-[#475569]">
                          {row.improvement ?? "Open Progress for the full history."}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}

function ChartTaskIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="none" aria-hidden>
      <path
        d="M3.5 14.5 7 10l3 3 5.5-6.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13 6.5h3v3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DocTaskIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="none" aria-hidden>
      <path
        d="M6 2.5h6l3.5 3.5V17a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M12 2.5v3.5h3.5M7.5 10h5M7.5 13h5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MailTaskIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="none" aria-hidden>
      <rect
        x="2.5"
        y="4.5"
        width="15"
        height="11"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="m3.5 6.5 6.5 5 6.5-5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CalendarSnapIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="none" aria-hidden>
      <rect
        x="3"
        y="4.5"
        width="14"
        height="12"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M3 8h14M7 3v3M13 3v3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <path
        d="M3.5 8h9M8.5 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <path
        d="M6 3.5 10.5 8 6 12.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CalendarTiny() {
  return (
    <svg viewBox="0 0 14 14" className="size-3.5" fill="none" aria-hidden>
      <rect x="2" y="3" width="10" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
      <path d="M2 5.5h10M5 1.5v2M9 1.5v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function InfoTiny() {
  return (
    <svg viewBox="0 0 14 14" className="size-3.5" fill="none" aria-hidden>
      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
      <path d="M7 6.2V9.5M7 4.5h.01" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
