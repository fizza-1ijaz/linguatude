"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import {
  BackToProgress,
  ProgressHeaderRight,
  ProgressPageHeader,
  PteBadge,
} from "@/app/components/dashboard/progress-shared";
import { useDashboardExam } from "@/app/components/dashboard/use-dashboard-exam";
import { useLearnerExamId } from "@/app/components/dashboard/use-learner-exam-id";
import { getDailyGoalMinutes, getStudyPlan, savePlanSettings } from "@/lib/plan";

const GOALS = [15, 30, 45, 60] as const;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
/** Monday = 0 … Sunday = 6 (mobile parity). */
const DAY_INDEX: Record<(typeof DAYS)[number], number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

const FOCUS_OPTIONS = [
  { key: "auto", label: "Auto" },
  { key: "listening", label: "Listening" },
  { key: "reading", label: "Reading" },
  { key: "writing", label: "Writing" },
  { key: "speaking", label: "Speaking" },
] as const;

export function ProgressPlanEditor() {
  const router = useRouter();
  const exam = useDashboardExam();
  const examId = useLearnerExamId(exam);
  const [goal, setGoal] = useState(30);
  const [studyDays, setStudyDays] = useState<Set<string>>(
    () => new Set(["Mon", "Tue", "Wed", "Thu", "Fri"]),
  );
  const [focus, setFocus] = useState<string>("auto");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const [plan, minutes] = await Promise.all([
          getStudyPlan(examId),
          getDailyGoalMinutes(examId),
        ]);
        if (cancelled) return;
        if (minutes && (GOALS as readonly number[]).includes(minutes)) {
          setGoal(minutes);
        }
        if (!plan) return;
        if (plan.studyDays?.length) {
          const names = plan.studyDays
            .map((i) => DAYS[i])
            .filter((d): d is (typeof DAYS)[number] => Boolean(d));
          if (names.length) setStudyDays(new Set(names));
        }
        if (plan.focusPreference) setFocus(plan.focusPreference);
      } catch {
        /* keep defaults */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [examId]);

  function toggleDay(day: string) {
    setStudyDays((prev) => {
      const next = new Set(prev);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
    setError(null);
  }

  async function handleSave() {
    if (saving) return;
    if (studyDays.size === 0) {
      setError("Choose at least one study day.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const days = [...studyDays]
        .map((d) => DAY_INDEX[d as (typeof DAYS)[number]])
        .filter((n) => typeof n === "number")
        .sort((a, b) => a - b);
      await savePlanSettings({
        examId,
        dailyMinutes: goal,
        studyDays: days,
        focus,
      });
      router.push("/dashboard/progress/plan");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save your plan. Please try again.",
      );
      setSaving(false);
    }
  }

  return (
    <DashboardShell
      title="Plan Editor"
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
          title="Plan Editor"
          subtitle="Adjust your plan to match the time you can commit and the days you want to study."
          badge={false}
        />

        {loading ? (
          <p className="text-sm text-[#64748B]">Loading your plan…</p>
        ) : null}

        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#141B2B]">Daily goal</h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Recommended based on your plan and progress.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {GOALS.map((g) => {
                const selected = goal === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGoal(g)}
                    className={`relative flex min-w-[4.75rem] flex-col items-center rounded-xl border-2 px-4 py-3 transition ${
                      selected
                        ? "border-[#2b5ce6] bg-white"
                        : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1]"
                    }`}
                  >
                    {g === 30 ? (
                      <span className="absolute -top-2.5 rounded bg-[#2b5ce6] px-1.5 py-0.5 text-[0.5625rem] font-bold uppercase tracking-wide text-white">
                        Recommended
                      </span>
                    ) : null}
                    <span
                      className={`text-xl font-bold ${
                        selected ? "text-[#312E81]" : "text-[#334155]"
                      }`}
                    >
                      {g}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        selected ? "text-[#2b5ce6]" : "text-[#94A3B8]"
                      }`}
                    >
                      min/day
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <p className="mt-5 inline-flex items-start gap-2 text-sm text-[#64748B]">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#2b5ce6] text-[0.625rem] font-bold text-white">
              i
            </span>
            30 min/day is the recommended pathway, not a Premium usage limit.
          </p>
        </section>

        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#141B2B]">Study days</h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Choose the days you want to study.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => {
                const on = studyDays.has(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`flex min-w-[3.25rem] flex-col items-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-bold transition ${
                      on
                        ? "bg-[#2b5ce6] text-white"
                        : "border border-[#E2E8F0] bg-white text-[#141B2B]"
                    }`}
                  >
                    {day}
                    {on ? (
                      <span className="flex size-4 items-center justify-center rounded-full bg-white/20 text-[0.625rem]">
                        ✓
                      </span>
                    ) : (
                      <>
                        <span className="text-[0.5625rem] font-medium text-[#94A3B8]">
                          Rest day
                        </span>
                        <span className="size-3.5 rounded-full border border-[#CBD5E1]" />
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-[#EEF2FF] px-3.5 py-3 text-sm text-[#1E40AF]">
            <CalCheckIcon />
            <p>
              <span className="font-bold">
                You&apos;ve selected {studyDays.size} study days.
              </span>{" "}
              Unselected days are planned rest days and help protect your streak.
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#141B2B]">Focus preference</h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Auto adapts from your gaps; or pin a skill temporarily.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {FOCUS_OPTIONS.map((opt) => {
                const selected = focus === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setFocus(opt.key)}
                    className={`min-w-[4.5rem] rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                      selected
                        ? "border-2 border-[#2b5ce6] bg-white text-[#2b5ce6]"
                        : "border border-[#E2E8F0] bg-white text-[#141B2B] hover:border-[#CBD5E1]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {error ? (
          <p className="rounded-xl border border-red-200 bg-[#FEF2F2] px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
          <p className="text-xs text-[#94A3B8] sm:mr-auto">
            Unsaved changes will be lost if you leave this page.
          </p>
          <Link
            href="/dashboard/progress/plan"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#334155] transition hover:bg-[#F8FAFC]"
          >
            Cancel
          </Link>
          <button
            type="button"
            disabled={saving || loading}
            onClick={() => void handleSave()}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-[#2b5ce6] px-5 text-sm font-semibold text-white transition hover:bg-[#244FE6] disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save Plan"}
          </button>
        </div>
      </div>
    </DashboardShell>
  );
}

function CalCheckIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="mt-0.5 size-4 shrink-0 text-[#2b5ce6]"
      fill="none"
      aria-hidden
    >
      <rect
        x="2.5"
        y="3.5"
        width="11"
        height="10"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M2.5 7h11M5.5 2.5v2M10.5 2.5v2M6 10.5l1.5 1.5 3-3"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
