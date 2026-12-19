"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DiagnosticSectionHeading,
  TipInfoIcon,
} from "@/app/components/diagnostic/diagnostic-ui";
import { DIAGNOSTIC_SKILL_ROUTES } from "@/app/components/diagnostic/diagnostic-test-shell";
import {
  ONBOARDING_ROUTES,
  readOnboardingState,
} from "@/app/components/onboarding/onboarding-state";
import { useDiagnosticSession } from "@/app/components/diagnostic/diagnostic-session-context";

const SECTION_SECONDS = 3 * 60;
const AUDIO_SECONDS = 3 * 60;

const SKILL_TABS = [
  { id: "listening", label: "Listening", icon: HeadphonesIcon },
  { id: "reading", label: "Reading", icon: BookIcon },
  { id: "writing", label: "Writing", icon: PenIcon },
  { id: "speaking", label: "Speaking", icon: MicIcon },
] as const;

const QUESTIONS = [
  {
    id: "q1",
    prompt: "What is the main topic of the conversation?",
    hint: "Choose ONE answer",
    options: [
      "City development and community spaces",
      "University course enrollment",
      "Travel booking for a holiday",
      "A job interview process",
    ],
  },
  {
    id: "q2",
    prompt: "What does the speaker say about the new community centre?",
    hint: "Choose ONE answer",
    options: [
      "It will replace the old library entirely",
      "It will include spaces for local events",
      "It is only open to students",
      "Construction has been cancelled",
    ],
  },
  {
    id: "q3",
    prompt: "What is the woman planning to do next?",
    hint: "Choose ONE answer",
    options: [
      "Visit the planning office",
      "Call her neighbour",
      "Leave the city",
      "Cancel her membership",
    ],
  },
] as const;

type Answers = Record<string, number | number[] | string | null>;

function formatTime(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function DiagnosticListeningTest() {
  const router = useRouter();
  const session = useDiagnosticSession();
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sectionLeft, setSectionLeft] = useState(SECTION_SECONDS);
  const [audioPos, setAudioPos] = useState(0);
  const [audioDuration, setAudioDuration] = useState(AUDIO_SECONDS);
  const [playing, setPlaying] = useState(false);
  const [audioDone, setAudioDone] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(0.7);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const waveformRef = useRef<HTMLDivElement | null>(null);
  const [barCount, setBarCount] = useState(64);
  const [answers, setAnswers] = useState<Answers>({
    q1: null,
    q2: null,
    q3: null,
  });
  const endedRef = useRef(false);

  const liveQuestions = session.listeningQuestions;
  const questionList = liveQuestions?.length
    ? liveQuestions.map((q) => ({
        id: q.id,
        prompt: q.text,
        hint:
          q.kind === "multiple"
            ? `Choose ${q.pick} answers`
            : q.kind === "gap"
              ? `Write no more than ${q.maxWords} words`
              : "Choose ONE answer",
        options: q.options,
        optionIds: q.optionIds,
        kind: q.kind,
        pick: q.pick,
      }))
    : QUESTIONS.map((q) => ({
        ...q,
        optionIds: q.options.map((_, i) => String(i)),
        kind: "single" as const,
        pick: 1,
      }));

  const questionsLocked = !audioDone;
  const answeredCount = questionList.filter((q) => {
    const value = answers[q.id];
    if (q.kind === "gap") return typeof value === "string" && value.trim().length > 0;
    if (q.kind === "multiple") return Array.isArray(value) && value.length > 0;
    return typeof value === "number";
  }).length;
  const allAnswered = answeredCount === questionList.length;
  const canSubmit = !questionsLocked && allAnswered && !submitting;

  useEffect(() => {
    const state = readOnboardingState();
    if (
      !state.exam ||
      !state.purposeDone ||
      !state.dailyMinutes ||
      !state.experienceDone ||
      !state.goalsDone ||
      !state.studyDaysDone ||
      !state.focusDone
    ) {
      router.replace(ONBOARDING_ROUTES.diagnostic);
      return;
    }
    setReady(true);
  }, [router]);

  useEffect(() => {
    if (!ready || !session.isLive) return;
    let revoked: string | null = null;
    void (async () => {
      try {
        const bytes = await session.getListeningAudio();
        const blob = new Blob([bytes.buffer as ArrayBuffer], {
          type: "audio/mpeg",
        });
        const url = URL.createObjectURL(blob);
        revoked = url;
        setAudioUrl(url);
      } catch (err) {
        console.warn("listening audio:", err);
      }
    })();
    return () => {
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [ready, session.isLive, session]);

  useEffect(() => {
    setAnswers(
      Object.fromEntries(questionList.map((q) => [q.id, null])) as Answers,
    );
    // Only when live question ids change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveQuestions?.map((q) => q.id).join("|")]);

  // Hide page scrollbars while this screen is mounted
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("hide-scrollbar");
    return () => root.classList.remove("hide-scrollbar");
  }, []);

  // Section countdown (display only — does not force navigation)
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => {
      setSectionLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [ready]);

  // Fill waveform to the full width of the audio card
  useEffect(() => {
    const el = waveformRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      // ~5px per bar including gap so bars span edge-to-edge
      setBarCount(Math.max(40, Math.floor(w / 5)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready]);

  // Simulated audio progress (sample mode) or real audio element
  useEffect(() => {
    if (!ready || !playing || audioDone || audioUrl) return;
    const tickMs = 1000 / speed;
    const id = window.setInterval(() => {
      setAudioPos((p) => {
        if (p + 1 >= AUDIO_SECONDS) {
          setPlaying(false);
          setAudioDone(true);
          setAudioDuration(AUDIO_SECONDS);
          return AUDIO_SECONDS;
        }
        return p + 1;
      });
    }, tickMs);
    return () => window.clearInterval(id);
  }, [ready, playing, audioDone, speed, audioUrl]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !audioUrl) return;
    el.playbackRate = speed;
    el.volume = volume;
  }, [audioUrl, speed, volume]);

  const waveform = useMemo(
    () =>
      Array.from({ length: barCount }, (_, i) => {
        const wave =
          0.35 +
          0.45 * Math.abs(Math.sin(i * 0.45 + audioPos * 0.08)) +
          0.2 * Math.abs(Math.sin(i * 0.17));
        return Math.min(1, wave);
      }),
    [audioPos, barCount],
  );

  const progressPct = audioDone
    ? 100
    : audioDuration > 0
      ? Math.min(100, (audioPos / audioDuration) * 100)
      : 0;

  async function submitSection() {
    if (!canSubmit) return;
    setSubmitting(true);
    endedRef.current = true;
    if (session.isLive) {
      const mapped: Record<string, string | string[]> = {};
      for (const q of questionList) {
        const value = answers[q.id];
        if (q.kind === "gap" && typeof value === "string" && value.trim()) {
          mapped[q.id] = value.trim();
        } else if (q.kind === "multiple" && Array.isArray(value)) {
          mapped[q.id] = value
            .slice()
            .sort((a, b) => a - b)
            .map((idx) => q.optionIds[idx] ?? String(idx));
        } else if (typeof value === "number") {
          mapped[q.id] = q.optionIds[value] ?? String(value);
        }
      }
      await session.submitListening(mapped);
    }
    router.push(ONBOARDING_ROUTES.diagnosticReading);
  }

  function cycleSpeed() {
    setSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : 1));
  }

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f4f6fb] text-sm text-[#64748b]">
        Loading…
      </div>
    );
  }

  return (
    <div className="diagnostic-test flex min-h-dvh flex-col bg-[#f4f6fb] text-[#141b2b]">
      {/* Top bar */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8ebf5] bg-white px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Image
            src="/linguatude.webp"
            alt=""
            width={32}
            height={32}
            className="size-8 shrink-0 overflow-hidden rounded-lg object-cover"
            priority
          />
          <p className="truncate text-sm font-bold text-[#2b5ce6] sm:text-base">
            Linguatude
          </p>
        </div>

        <nav className="order-3 flex w-full justify-center gap-1 sm:order-none sm:w-auto sm:gap-2">
          {SKILL_TABS.map((tab) => {
            const active = tab.id === "listening";
            const Icon = tab.icon;
            return (
              <Link
                key={tab.id}
                href={DIAGNOSTIC_SKILL_ROUTES[tab.id]}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold transition sm:px-3 ${
                  active
                    ? "border-b-2 border-[#2b5ce6] text-[#2b5ce6]"
                    : "text-[#94a3b8] hover:text-[#64748b]"
                }`}
              >
                <Icon className="size-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="inline-flex items-center gap-2 rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 text-sm font-semibold text-[#141b2b]">
          <ClockIcon className="size-4 text-[#2b5ce6]" />
          <span className="tabular-nums">
            Time remaining: {formatTime(sectionLeft)}
          </span>
        </div>
      </header>

      {/* Body — page scrolls; no nested scroll areas */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 items-start gap-4 px-4 py-4 pb-[7.5rem] sm:px-6 sm:pb-[6.5rem] lg:gap-6">
        <main className="flex min-w-0 flex-1 flex-col gap-3 pb-4">
          <DiagnosticSectionHeading
            skill="Listening"
            section="Section 1 of 4"
          />

          <div className="flex items-start gap-2.5 rounded-2xl bg-[#2b5ce6] px-4 py-3 text-sm font-medium text-white sm:px-5">
            <TipInfoIcon className="mt-0.5 size-5" />
            <p>
              Listen to the audio, then answer the questions below. You can take
              notes while listening.
            </p>
          </div>

          {/* Audio player */}
          <section className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <span className="rounded-full bg-[#eef2ff] px-2.5 py-1 text-xs font-semibold text-[#2b5ce6]">
                Audio 1 of 1
              </span>
              <h2 className="flex-1 text-center text-base font-bold text-[#141b2b] sm:text-lg">
                City Development and Community Spaces
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  playing
                    ? "bg-[#eef2ff] text-[#2b5ce6]"
                    : audioDone
                      ? "bg-[#ecfdf5] text-[#059669]"
                      : "bg-[#f1f5f9] text-[#64748b]"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    playing
                      ? "animate-pulse bg-[#2b5ce6]"
                      : audioDone
                        ? "bg-[#059669]"
                        : "bg-[#94a3b8]"
                  }`}
                />
                {playing
                  ? "Audio is playing..."
                  : audioDone
                    ? "Audio finished"
                    : "Paused"}
              </span>
            </div>

            {audioUrl ? (
              <audio
                ref={audioRef}
                src={audioUrl}
                preload="auto"
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration;
                  if (Number.isFinite(d) && d > 0) {
                    setAudioDuration(d);
                  }
                }}
                onTimeUpdate={(e) => {
                  const el = e.currentTarget;
                  setAudioPos(el.currentTime);
                  if (Number.isFinite(el.duration) && el.duration > 0) {
                    setAudioDuration(el.duration);
                  }
                }}
                onEnded={(e) => {
                  const d = e.currentTarget.duration;
                  if (Number.isFinite(d) && d > 0) {
                    setAudioDuration(d);
                    setAudioPos(d);
                  }
                  setPlaying(false);
                  setAudioDone(true);
                }}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                className="hidden"
              />
            ) : null}

            <div className="mt-4 flex items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => {
                  const el = audioRef.current;
                  if (el && audioUrl) {
                    if (audioDone) {
                      el.currentTime = 0;
                      setAudioPos(0);
                      setAudioDone(false);
                      void el.play();
                      return;
                    }
                    if (el.paused) void el.play();
                    else el.pause();
                    return;
                  }
                  if (audioDone) {
                    setAudioPos(0);
                    setAudioDone(false);
                    setPlaying(true);
                    return;
                  }
                  setPlaying((p) => !p);
                }}
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#2b5ce6] text-white shadow-sm transition hover:bg-[#244fe6] sm:size-14"
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>

              <div className="min-w-0 flex-1">
                <div
                  ref={waveformRef}
                  className="flex h-10 w-full items-end gap-px"
                >
                  {waveform.map((h, i) => (
                    <span
                      key={i}
                      className={`min-w-0 flex-1 rounded-full ${
                        playing ? "bg-[#2b5ce6]/70" : "bg-[#93a4d6]/55"
                      }`}
                      style={{ height: `${Math.max(12, h * 100)}%` }}
                    />
                  ))}
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
                  <div
                    className="h-full rounded-full bg-[#2b5ce6] transition-[width] duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between text-xs font-medium tabular-nums text-[#64748b]">
                  <span>{formatTime(audioPos)}</span>
                  <span>{formatTime(audioDuration)}</span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#f1f5f9] pt-3">
              <div className="flex items-center gap-2">
                <VolumeIcon className="size-4 text-[#64748b]" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="h-1.5 w-24 accent-[#2b5ce6]"
                  aria-label="Volume"
                />
              </div>
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={cycleSpeed}
                  className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1 text-xs font-bold text-[#141b2b] transition hover:bg-[#f1f5f9]"
                >
                  {speed}x
                </button>
                <button
                  type="button"
                  className="rounded-lg p-1.5 text-[#64748b] transition hover:bg-[#f1f5f9]"
                  aria-label="Settings"
                >
                  <GearIcon className="size-4" />
                </button>
              </div>
            </div>
          </section>

          {/* Locked banner — shown while audio has not finished */}
          {questionsLocked ? (
            <div className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3.5">
              <LockIcon className="mt-0.5 size-4 shrink-0 text-[#6B7280]" />
              <div>
                <p className="text-sm font-semibold text-[#111827]">
                  Questions are locked while the audio is playing.
                </p>
                <p className="mt-0.5 text-sm text-[#6B7280]">
                  You will be able to answer the questions after the audio
                  finishes.
                </p>
              </div>
            </div>
          ) : null}

          {/* Questions */}
          <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:p-5">
            <h3 className="text-base font-bold text-[#111827]">
              Questions{" "}
              <span className="font-medium text-[#9CA3AF]">
                ({answeredCount} / {questionList.length} answered)
              </span>
            </h3>

            <ul
              className={`mt-3 divide-y divide-[#E5E7EB] border-t border-[#E5E7EB] ${
                questionsLocked ? "select-none blur-[2.5px]" : ""
              }`}
            >
              {questionList.map((q, index) => {
                const selected = answers[q.id];
                return (
                  <li key={q.id} className="py-3.5 first:pt-3 last:pb-2">
                    <div className="flex items-start gap-3">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#DBEAFE] text-sm font-bold text-[#1E40AF]">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[#374151]">
                          {q.prompt}
                        </p>
                        <p className="mt-0.5 text-sm text-[#9CA3AF]">{q.hint}</p>

                        {!questionsLocked && q.kind === "gap" ? (
                          <input
                            value={typeof selected === "string" ? selected : ""}
                            onChange={(e) =>
                              setAnswers((prev) => ({
                                ...prev,
                                [q.id]: e.target.value,
                              }))
                            }
                            className="mt-3 h-11 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm"
                          />
                        ) : null}
                        {!questionsLocked && q.kind !== "gap" ? (
                          <div className="mt-3 flex flex-col gap-2">
                            {q.options.map((opt, oi) => {
                              const checked =
                                q.kind === "multiple"
                                  ? Array.isArray(selected) && selected.includes(oi)
                                  : selected === oi;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    setAnswers((prev) => {
                                      if (q.kind !== "multiple") {
                                        return { ...prev, [q.id]: oi };
                                      }
                                      const current = Array.isArray(prev[q.id])
                                        ? [...(prev[q.id] as number[])]
                                        : [];
                                      const next = current.includes(oi)
                                        ? current.filter((n) => n !== oi)
                                        : current.length >= q.pick
                                          ? current
                                          : [...current, oi];
                                      return { ...prev, [q.id]: next };
                                    })
                                  }
                                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                                    checked
                                      ? "border-[#2b5ce6] bg-[#eef2ff] font-medium text-[#141b2b]"
                                      : "border-[#e2e8f0] bg-white text-[#334155] hover:bg-[#f8fafc]"
                                  }`}
                                >
                                  <span
                                    className={`flex size-4 shrink-0 items-center justify-center rounded-full border-2 ${
                                      checked
                                        ? "border-[#2b5ce6] bg-[#2b5ce6] shadow-[inset_0_0_0_2px_white]"
                                        : "border-[#cbd5e1]"
                                    }`}
                                  />
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                      {questionsLocked ? (
                        <LockIcon className="mt-1 size-4 shrink-0 text-[#9CA3AF]" />
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#F3F4F6] px-3.5 py-2.5 text-sm text-[#6B7280]">
              <InfoCircleIcon className="mt-0.5 size-4 shrink-0 text-[#6B7280]" />
              <p>
                You must answer all questions to enable the Submit section
                button.
              </p>
            </div>
          </section>
        </main>

        {/* Sidebar — both cards stick while the page scrolls */}
        <aside className="hidden w-72 shrink-0 lg:block xl:w-80">
          <div className="sticky top-[5.25rem] flex flex-col gap-4">
            <div className="rounded-2xl border border-[#E0E7FF] bg-[#F5F7FF] p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#2b5ce6]">
                <SectionInfoHeaderIcon className="size-4" />
                Section info
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#111827]">Listening</h3>
              <p className="mt-1.5 text-sm leading-6 text-[#6B7280]">
                You will hear an audio recording. Listen carefully and then
                answer the questions that follow.
              </p>
              <div className="mt-4 space-y-3 border-t border-[#E5E7EB] pt-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[#4B5563]">
                    <ClockIcon className="size-4 shrink-0 text-[#9CA3AF]" />
                    Section time
                  </span>
                  <span className="font-bold text-[#111827]">3 minutes</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[#4B5563]">
                    <QuestionCircleIcon className="size-4 shrink-0 text-[#9CA3AF]" />
                    Questions
                  </span>
                  <span className="font-bold text-[#111827]">3 questions</span>
                </div>
              </div>
            </div>

            {questionsLocked ? (
              <div className="flex flex-col items-center rounded-2xl border border-[#E5E7EB] bg-white px-5 py-7 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-[#EEF2FF] text-[#2b5ce6]">
                  <LockIcon className="size-6" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-[#111827]">
                  Questions locked
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#6B7280]">
                  Please listen to the entire audio. The questions will appear
                  automatically when it finishes.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] p-5 text-center">
                <h3 className="text-base font-bold text-[#065F46]">
                  Questions unlocked
                </h3>
                <p className="mt-1.5 text-sm text-[#047857]">
                  Select one answer for each question, then submit the section.
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Footer — fixed bottom bar */}
      <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e8ebf5] bg-white shadow-[0_-4px_24px_rgba(15,23,42,0.06)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex max-w-3xl items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#4B5563]">
            <ClockIcon className="size-5 shrink-0 text-[#2b5ce6]" />
            <p>
              If time runs out, your answers will be submitted automatically and
              the test will move to the next section.
            </p>
          </div>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={submitSection}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2b5ce6] px-5 text-sm font-semibold text-white transition hover:bg-[#244fe6] disabled:cursor-not-allowed disabled:bg-[#93c5fd] sm:h-12 sm:text-base"
          >
            Submit section
            <Image
              src="/onboarding/icon-arrow-sm.svg"
              alt=""
              width={16}
              height={16}
              className="size-4"
            />
          </button>
        </div>
      </footer>
    </div>
  );
}

function ClockIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M12 8v4.5l3 1.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SectionInfoHeaderIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M12 8v4.5l2.5 1.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function QuestionCircleIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.25c-.7.4-1.1.9-1.1 1.75V14"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M12 17h.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LockIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="5"
        y="10"
        width="14"
        height="10"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M8 10V7a4 4 0 0 1 8 0v3"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function InfoCircleIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M12 11v5M12 8h.01"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M8 5.5v13l11-6.5L8 5.5z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}

function VolumeIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 10v4h3l4 3V7L7 10H4z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M16 9.5a3.5 3.5 0 0 1 0 5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function GearIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6.2 6.2l1.4 1.4M16.4 16.4l1.4 1.4M17.8 6.2l-1.4 1.4M7.6 16.4l-1.4 1.4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function HeadphonesIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 13v3.5A2.5 2.5 0 0 0 6.5 19H8v-6H6.5A2.5 2.5 0 0 0 4 15.5V13a8 8 0 1 1 16 0v2.5A2.5 2.5 0 0 1 17.5 18H16v-5h1.5A2.5 2.5 0 0 1 20 15.5V13"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BookIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15.5H7.5A2.5 2.5 0 0 0 5 21V5.5z"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path d="M5 18.5h14" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

function PenIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 20l4.2-1.1L19 8.1 15.9 5 5.1 15.8 4 20z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MicIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="9"
        y="3"
        width="6"
        height="11"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
