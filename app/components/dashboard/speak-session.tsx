"use client";

import { NotificationBellButton } from "@/app/components/dashboard/notification-bell-button";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import { useDashboardExam } from "@/app/components/dashboard/use-dashboard-exam";
import { toDashboardExamId } from "@/lib/exam-ids";
import {
  startSpeakingRecorder,
  submitSpeakingRecording,
  type RecorderHandle,
} from "@/lib/speaking-recorder";

const RECORDING_SECONDS = 47;
const WAVEFORM_BARS = 48;
const FALLBACK_PROMPT =
  "Do you prefer to read books, watch movies, or listen to music in your free time? Why do you prefer that?";

export function SpeakSession() {
  const router = useRouter();
  const exam = useDashboardExam();
  const examId = toDashboardExamId(exam);
  const [phase, setPhase] = useState<"ready" | "recording">("ready");
  const [remaining, setRemaining] = useState(RECORDING_SECONDS);
  const [tick, setTick] = useState(0);
  const [itemId, setItemId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState(FALLBACK_PROMPT);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<RecorderHandle | null>(null);
  const finishingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const { nextPracticeItem } = await import("@/lib/items");
        const first = await nextPracticeItem(
          examId,
          exam === "pte" ? "read_aloud" : "speaking_part1",
        );
        if (cancelled || !first) return;
        setItemId(first.id);
        const content = first.payload ?? {};
        const text =
          (typeof content.prompt === "string" && content.prompt) ||
          (typeof content.text === "string" && content.text) ||
          (typeof content.question === "string" && content.question) ||
          null;
        if (text) setPrompt(text);
      } catch {
        /* keep fallback prompt; itemId stays null until record */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [exam, examId]);

  const finishAndUpload = useCallback(async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setUploading(true);
    setError(null);
    try {
      const handle = recorderRef.current;
      recorderRef.current = null;
      const blob = handle ? await handle.stop() : null;
      const resolvedItemId = itemId || `practice_speaking_${Date.now()}`;
      if (blob && blob.size > 0) {
        const attemptId = await submitSpeakingRecording({
          examId,
          itemId: resolvedItemId,
          blob,
          mode: "practice",
        });
        try {
          window.sessionStorage.setItem(
            "linguatude_last_speaking_attempt",
            attemptId,
          );
        } catch {
          /* ignore */
        }
      }
      router.push("/dashboard/speak/feedback");
    } catch (err) {
      finishingRef.current = false;
      setUploading(false);
      setPhase("ready");
      setError(
        err instanceof Error
          ? err.message
          : "Could not upload your recording. Please try again.",
      );
    }
  }, [examId, itemId, router]);

  const startRecording = useCallback(async () => {
    setError(null);
    try {
      const handle = await startSpeakingRecorder();
      recorderRef.current = handle;
      setRemaining(RECORDING_SECONDS);
      setTick(0);
      setPhase("recording");
    } catch {
      setError(
        "Microphone access is required. Enable it in your browser settings.",
      );
      router.push("/dashboard/speak/microphone");
    }
  }, [router]);

  const stopRecording = useCallback(() => {
    void finishAndUpload();
  }, [finishAndUpload]);

  const endSession = useCallback(() => {
    recorderRef.current?.cancel();
    recorderRef.current = null;
    router.push("/dashboard/speak");
  }, [router]);

  useEffect(() => {
    if (phase !== "recording") return;

    const countdown = window.setInterval(() => {
      setRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    const anim = window.setInterval(() => {
      setTick((t) => t + 1);
    }, 80);

    return () => {
      window.clearInterval(countdown);
      window.clearInterval(anim);
    };
  }, [phase]);

  useEffect(() => {
    if (phase === "recording" && remaining <= 0) {
      void finishAndUpload();
    }
  }, [phase, remaining, finishAndUpload]);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
    };
  }, []);

  const waveformHeights = useMemo(() => {
    return Array.from({ length: WAVEFORM_BARS }, (_, i) => {
      const center = (WAVEFORM_BARS - 1) / 2;
      const dist = Math.abs(i - center) / center;
      const envelope = Math.cos(dist * Math.PI * 0.5);
      const wave =
        0.35 +
        0.65 *
          Math.abs(
            Math.sin(i * 0.55 + tick * 0.35) *
              Math.cos(i * 0.22 - tick * 0.18),
          );
      return Math.max(0.12, envelope * wave);
    });
  }, [tick]);

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const stoppingIn = Math.min(3, remaining);

  if (phase === "recording" || uploading) {
    return (
      <div
        role="dialog"
        aria-label="Recording"
        className="fixed inset-0 z-50 flex flex-col bg-[#0B1220] text-white"
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-8 sm:pt-6">
          <p className="max-w-3xl text-left text-base font-medium leading-7 text-white sm:text-lg sm:leading-8">
            {prompt}
          </p>
          <button
            type="button"
            onClick={endSession}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#0B1220] transition hover:bg-white/90"
            aria-label="Close session"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center px-4">
          <div
            className="flex h-40 w-full max-w-3xl items-center justify-center gap-[3px] sm:h-48 sm:gap-1"
            aria-hidden
          >
            {waveformHeights.map((h, i) => (
              <span
                key={i}
                className="w-[3px] rounded-full bg-[#2b5ce6] transition-[height] duration-75 sm:w-1"
                style={{
                  height: `${h * 100}%`,
                  opacity: Math.max(
                    0.25,
                    1 - Math.abs(i - WAVEFORM_BARS / 2) / (WAVEFORM_BARS / 1.6),
                  ),
                }}
              />
            ))}
          </div>

          <div className="mt-8 space-y-2 text-center">
            <p className="text-base font-semibold text-white sm:text-lg">
              {uploading
                ? "Uploading your answer…"
                : `Recording — ${mm}:${ss} remaining`}
            </p>
            {!uploading ? (
              <>
                <p className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#EF4444]">
                  <MutedMicIcon />
                  Stopping in {stoppingIn}...
                </p>
                <p className="text-sm text-white/80">Tap stop when you finish</p>
              </>
            ) : null}
          </div>
        </div>

        {!uploading ? (
          <div className="flex flex-col items-center gap-4 px-4 pb-10 sm:pb-12">
            <button
              type="button"
              onClick={stopRecording}
              className="flex size-[4.5rem] items-center justify-center rounded-full bg-[#EF4444] text-white shadow-[0_0_0_8px_rgba(239,68,68,0.25)] transition hover:bg-[#DC2626]"
              aria-label="Stop recording"
            >
              <span className="size-5 rounded-[3px] bg-white" />
            </button>
            <button
              type="button"
              onClick={stopRecording}
              className="rounded-xl border border-white/70 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Stop recording
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <DashboardShell
      title="Question"
      contentBgClassName="bg-white"
      mainClassName="flex-1 px-4 sm:px-6 lg:px-[1cm] py-5"
      headerLeft={
        <Link
          href="/dashboard/speak/setup"
          className="inline-flex size-10 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-[#E2E8F0] transition hover:bg-[#F8FAFC]"
          aria-label="Back to Practice Setup"
        >
          <BackIcon />
        </Link>
      }
      headerRight={
        <div className="flex items-center gap-3">
          <NotificationBellButton />
        </div>
      }
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center">
        {error ? (
          <p className="mb-4 w-full rounded-xl border border-red-200 bg-[#FEF2F2] px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <div className="relative flex w-full items-start">
          <div className="mx-auto w-full max-w-xl px-10 sm:px-12">
            <p className="text-center text-sm font-semibold text-[#334155]">
              Speaking practice
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="h-full rounded-full bg-[#2b5ce6]"
                style={{ width: "40%" }}
              />
            </div>
          </div>
          <Link
            href="/dashboard/speak"
            className="absolute right-0 top-0 inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] transition hover:bg-white"
            aria-label="Close session"
          >
            <CloseIcon />
          </Link>
        </div>

        <div className="mt-8 w-full rounded-2xl border border-white bg-white p-6 shadow-[0_10px_40px_-20px_rgba(15,23,42,0.35)] sm:p-8 lg:p-10">
          <span className="inline-flex rounded-lg bg-[#EEF2FF] px-3 py-1 text-xs font-semibold text-[#2b5ce6]">
            Part 1
          </span>
          <p className="mt-8 text-center text-lg font-bold leading-8 text-[#1E293B] sm:text-xl sm:leading-9">
            {prompt}
          </p>
        </div>

        <div className="relative mt-10 flex items-center justify-center">
          <button
            type="button"
            onClick={() => void startRecording()}
            className="relative flex size-[4.25rem] items-center justify-center rounded-full bg-[#F97316] text-white shadow-[0_8px_24px_-6px_rgba(249,115,22,0.55)] transition hover:bg-[#EA580C] sm:size-[4.75rem]"
            aria-label="Record answer"
          >
            <MicButtonIcon />
          </button>
        </div>

        <p className="mt-5 text-center text-base font-bold text-[#141B2B]">
          Tap to start recording
        </p>
      </div>
    </DashboardShell>
  );
}

function BackIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <path
        d="M10 3.5 5.5 8 10 12.5"
        stroke="#141b2b"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 14 14" className="size-3.5" fill="none" aria-hidden>
      <path
        d="M3.5 3.5 10.5 10.5M10.5 3.5 3.5 10.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MicButtonIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-7" fill="none" aria-hidden>
      <rect x="9" y="3" width="6" height="10" rx="3" fill="currentColor" />
      <path
        d="M6 11a6 6 0 0 0 12 0M12 17v3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MutedMicIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <path
        d="M6 3.2v5.1a2 2 0 0 0 3.4 1.4M10 6.2V5.2a2 2 0 0 0-3.2-1.6"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M3.5 3.5 12.5 12.5M4.2 9.2A4 4 0 0 0 12 8.5M8 12.5v1.2"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}
