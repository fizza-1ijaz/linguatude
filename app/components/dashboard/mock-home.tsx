"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import { useDashboardExam } from "@/app/components/dashboard/use-dashboard-exam";
import { useExamEntitlement } from "@/app/components/dashboard/use-exam-entitlement";
import { hasPremiumAccess } from "@/lib/entitlements";
import { toDashboardExamId } from "@/lib/exam-ids";
import {
  advanceMockState,
  createMockSession,
  findActiveMockSessionId,
  listMockHistory,
  MockError,
  type MockHistoryEntry,
} from "@/lib/mock";

const MOCK_SESSION_KEY = "linguatude_mock_session_id";

const TONE = {
  green: { text: "text-[#16A34A]", ring: "border-[#16A34A]", bg: "bg-[#DCFCE7]" },
  orange: { text: "text-[#EA580C]", ring: "border-[#EA580C]", bg: "bg-[#FFEDD5]" },
  red: { text: "text-[#DC2626]", ring: "border-[#DC2626]", bg: "bg-[#FEE2E2]" },
  blue: { text: "text-[#2563EB]", ring: "border-[#2563EB]", bg: "bg-[#DBEAFE]" },
} as const;

function scoreTone(n: number | null, scale: string): keyof typeof TONE {
  if (n == null) return "orange";
  if (scale === "score") {
    if (n >= 65) return "green";
    if (n >= 50) return "orange";
    return "red";
  }
  if (n >= 7) return "green";
  if (n >= 6) return "orange";
  return "red";
}

function formatOverall(n: number | null, scale: string): string {
  if (n == null) return "—";
  if (scale === "score") return String(Math.round(n));
  return n.toFixed(1);
}

export function MockHome() {
  const router = useRouter();
  const exam = useDashboardExam();
  const examId = toDashboardExamId(exam);
  const { ent } = useExamEntitlement(exam);
  const premium = hasPremiumAccess(ent);
  const [history, setHistory] = useState<MockHistoryEntry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needPremium, setNeedPremium] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const [hist, active] = await Promise.all([
          listMockHistory(),
          findActiveMockSessionId(),
        ]);
        if (cancelled) return;
        setHistory(hist.slice(0, 8));
        setActiveId(active);
      } catch {
        if (!cancelled) setHistory([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function startMock(kind: "quick" | "full") {
    if (starting) return;
    const { ensureAiConsent } = await import("@/lib/ai-consent");
    if (!(await ensureAiConsent())) return;
    setStarting(true);
    setError(null);
    setNeedPremium(false);
    try {
      const session = await createMockSession(examId, kind);
      try {
        await advanceMockState(session.sessionId, "start");
      } catch {
        /* start may already be applied by create */
      }
      try {
        window.sessionStorage.setItem(MOCK_SESSION_KEY, session.sessionId);
      } catch {
        /* ignore */
      }
      router.push("/dashboard/mock/listening");
    } catch (err) {
      if (err instanceof MockError) {
        if (err.code.includes("permission-denied")) {
          setNeedPremium(true);
          setError("Full Mock Tests require Trial or Premium access.");
        } else if (err.activeSessionId) {
          setActiveId(err.activeSessionId);
          setError("You already have a mock in progress. Resume it below.");
        } else {
          setError(err.message);
        }
      } else {
        setError(
          err instanceof Error ? err.message : "Could not start mock test.",
        );
      }
      setStarting(false);
    }
  }

  function resumeActive() {
    if (!activeId) return;
    void (async () => {
      const { ensureAiConsent } = await import("@/lib/ai-consent");
      if (!(await ensureAiConsent())) return;
      try {
        window.sessionStorage.setItem(MOCK_SESSION_KEY, activeId);
      } catch {
        /* ignore */
      }
      router.push("/dashboard/mock/listening");
    })();
  }

  const last = history[0];
  const lastLabel = last?.finishedAt
    ? last.finishedAt.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <DashboardShell
      title="Mock Tests"
      subtitle="Practice with timed full exams and track your history."
      contentBgClassName="bg-white"
      mainClassName="flex px-4 sm:px-6 lg:px-[1cm] flex-1 flex-col py-5"
    >
      <div className="mx-auto w-full max-w-6xl space-y-5 pb-10">
        {error ? (
          <p
            className={`rounded-xl border px-4 py-3 text-sm ${
              needPremium
                ? "border-[#FDBA74] bg-[#FFF7ED] text-[#9A3412]"
                : "border-red-200 bg-[#FEF2F2] text-red-700"
            }`}
          >
            {error}{" "}
            {needPremium ? (
              <Link href="/dashboard/premium" className="font-semibold underline">
                Upgrade
              </Link>
            ) : null}
          </p>
        ) : null}

        {activeId ? (
          <div className="flex flex-col gap-3 rounded-xl border border-[#FDBA74] bg-[#FFF7ED] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#141B2B]">
              You have a mock test in progress.
            </p>
            <button
              type="button"
              onClick={resumeActive}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-[#EA580C] px-3.5 text-sm font-semibold text-white transition hover:bg-[#C2410C]"
            >
              Resume Test
            </button>
          </div>
        ) : null}

        <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="flex flex-col gap-5">
            <section className="overflow-hidden rounded-2xl border border-[#FDBA74] bg-white shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)] ui-fade-up-delay-1">
              <div className="h-1.5 bg-[#F97316]" />
              <div className="p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-[#F97316] text-white">
                    <BoltIcon />
                  </span>
                  <h2 className="text-lg font-bold text-[#141B2B]">Quick Mock Test</h2>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["45 minutes", "All 4 skills", "Free, Trial & Premium"].map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-semibold text-[#EA580C]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-sm text-[#64748B]">
                  A shorter mock across all four skills. Questions and timing come
                  from the server, the same way as the mobile app.
                </p>
                <button
                  type="button"
                  disabled={starting}
                  onClick={() => void startMock("quick")}
                  className="mt-4 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#2b5ce6] text-sm font-semibold text-white transition hover:bg-[#244FE6] disabled:opacity-60"
                >
                  {starting ? "Starting…" : "Start Quick Mock"}
                </button>
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-[#BFDBFE] bg-white shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)] ui-fade-up-delay-2">
              <div className="h-1.5 bg-[#2b5ce6]" />
              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-full bg-[#2b5ce6] text-white">
                      <ShieldCheckIcon />
                    </span>
                    <h2 className="text-lg font-bold text-[#141B2B]">Full Mock Test</h2>
                  </div>
                  {premium ? null : (
                    <span className="flex size-8 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B]">
                      <LockIcon />
                    </span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[exam === "pte" ? "~2 hours" : "~165 minutes", "Full exam format", "Trial & Premium"].map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-sm leading-6 text-[#64748B]">
                  Full-length simulation matching real exam timing exactly.
                  <br />
                  The most accurate estimate available on the platform.
                </p>
                <div className="mt-4 flex flex-col gap-3 rounded-xl bg-[#F1F5F9] px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                  <p className="inline-flex items-center gap-2 text-sm text-[#64748B]">
                    {premium ? null : <LockIcon />}
                    {premium
                      ? "Full mock tests are included in your plan."
                      : "Full Mock Tests require Trial or Premium access."}
                  </p>
                  <button
                    type="button"
                    disabled={starting}
                    onClick={() => void startMock("full")}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-[#BFDBFE] bg-white px-4 text-sm font-bold text-[#2b5ce6] transition hover:bg-[#EEF2FF] disabled:opacity-60"
                  >
                    {starting ? "Starting…" : "Start Full Mock"}
                  </button>
                </div>
              </div>
            </section>
          </div>

          <section className="flex h-full flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.12)] sm:p-6 ui-fade-up-delay-3">
            <h2 className="text-base font-bold text-[#141B2B]">Your mock test history</h2>
            {loading ? (
              <p className="mt-4 text-sm text-[#64748B]">Loading history…</p>
            ) : history.length === 0 ? (
              <p className="mt-4 flex-1 text-sm text-[#64748B]">
                No scored mocks yet. Start a Full Mock when you&apos;re ready.
              </p>
            ) : (
              <ul className="mt-4 flex flex-1 flex-col gap-2.5">
                {history.map((row) => {
                  const overallTone = scoreTone(row.overall, row.scale);
                  const overall = TONE[overallTone];
                  const tag =
                    row.kind === "quick"
                      ? "bg-[#FFEDD5] text-[#EA580C]"
                      : "bg-[#DBEAFE] text-[#2563EB]";
                  const dateLabel = row.finishedAt
                    ? row.finishedAt.toLocaleDateString(undefined, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "—";
                  return (
                    <li key={row.sessionId}>
                      <Link
                        href={`/dashboard/mock/results?session=${encodeURIComponent(row.sessionId)}`}
                        className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 transition hover:border-[#BFDBFE] sm:gap-3.5 sm:px-3.5"
                      >
                        <div className="min-w-[5.5rem] shrink-0">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[0.6875rem] font-bold ${tag}`}
                          >
                            {row.kind === "quick" ? "Quick Mock" : "Full Mock"}
                          </span>
                          <p className="mt-1 text-xs text-[#94A3B8]">{dateLabel}</p>
                        </div>
                        <span
                          className={`flex size-11 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${overall.ring} ${overall.text}`}
                        >
                          {formatOverall(row.overall, row.scale)}
                        </span>
                        <span className="ml-auto shrink-0 text-[#CBD5E1]" aria-hidden>
                          ›
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="mt-4 text-center">
              <Link
                href="/dashboard/mock/full"
                className="text-sm font-semibold text-[#2b5ce6] transition hover:underline"
              >
                View all results →
              </Link>
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D1FAE5] bg-[#F4FAF6] px-4 py-4 sm:px-5 ui-fade-up">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#D1FAE5] text-[#166534]">
              <CalendarCheckIcon />
            </span>
            <div>
              <p className="text-sm font-bold text-[#1A4D32]">Ready for your next mock?</p>
              <p className="text-sm text-[#5C7C67]">
                {lastLabel
                  ? `Your last mock was on ${lastLabel}.`
                  : "Take your first mock when you feel ready."}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={starting}
            onClick={() => void startMock("full")}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#166534] px-4 text-sm font-bold text-white transition hover:bg-[#14532D] disabled:opacity-60"
          >
            {starting ? "Starting…" : "Start Full Mock"}
          </button>
        </div>
      </div>
    </DashboardShell>
  );
}

function BoltIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden>
      <path d="M9.2 1.5 3.5 9h4l-.7 5.5L13 7H9l.2-5.5Z" />
    </svg>
  );
}

function ShieldCheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <path
        d="M8 2.2 13 4.2v3.5c0 2.8-1.9 4.9-5 5.6-3.1-.7-5-2.8-5-5.6V4.2L8 2.2Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="m5.8 7.8 1.5 1.5 3-3"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 14 14" className="size-3.5" fill="none" aria-hidden>
      <rect x="3" y="6" width="8" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M5 6V4.5a2 2 0 0 1 4 0V6"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CalendarCheckIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="none" aria-hidden>
      <rect x="3" y="4.5" width="14" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M3 8h14M7 2.5v3M13 2.5v3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="m8 12 1.4 1.4L12.5 10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
