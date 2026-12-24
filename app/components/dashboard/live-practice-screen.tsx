"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import { LiveItemBody } from "@/app/components/dashboard/live-item-body";
import { McqMarkPopup } from "@/app/components/dashboard/mcq-mark-popup";
import { useDashboardExam } from "@/app/components/dashboard/use-dashboard-exam";
import { fetchExamItem, type ExamItem } from "@/lib/diagnostic";
import { toDashboardExamId } from "@/lib/exam-ids";
import { nextPracticeItem } from "@/lib/items";
import {
  buildResponse,
  emptyAnswer,
  isAnswerComplete,
  isMcqType,
  mcqMarkFromScores,
  type LiveAnswer,
} from "@/lib/live-answer";
import { kindForType, taskForType } from "@/lib/practice-catalog";
import {
  startSpeakingRecorder,
  submitSpeakingRecording,
  type RecorderHandle,
} from "@/lib/speaking-recorder";
import {
  submitAndScoreText,
  submitAndScoreWriting,
  waitForAttempt,
  type AttemptDoc,
} from "@/lib/attempts";

export function LivePracticeScreen({
  type,
  title,
  backHref,
  examId: examIdProp,
  mode = "practice",
  hideScore = false,
  continueLabel,
  onFinished,
}: {
  type: string;
  title?: string;
  backHref: string;
  examId?: string;
  mode?: string;
  hideScore?: boolean;
  continueLabel?: string;
  onFinished?: (attempt: AttemptDoc) => void;
}) {
  const exam = useDashboardExam();
  const examId = examIdProp ?? toDashboardExamId(exam);
  const task = taskForType(type);
  const heading = title ?? task?.title ?? "Practice";
  const kind = kindForType(type);

  const [item, setItem] = useState<ExamItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [answer, setAnswer] = useState<LiveAnswer>(emptyAnswer(null));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AttemptDoc | null>(null);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<RecorderHandle | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    setRecording(false);
    try {
      const next = await Promise.race([
        nextPracticeItem(examId, type),
        new Promise<never>((_, reject) => {
          window.setTimeout(
            () => reject(new Error("No question available right now.")),
            10000,
          );
        }),
      ]);
      if (next && !next.examId) next.examId = examId;
      setItem(next);
      setAnswer(emptyAnswer(next));
      if (!next) setError("No question is available for this task yet.");
    } catch (err) {
      setItem(null);
      setError(err instanceof Error ? err.message : "Could not load a question.");
    } finally {
      setLoading(false);
    }
  }, [examId, type]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitObjectiveOrWriting() {
    if (!item || busy || !isAnswerComplete(item, answer)) return;
    setBusy(true);
    setError(null);
    try {
      const response = buildResponse(item, answer);
      const attemptId =
        kind === "writing"
          ? await submitAndScoreWriting({
              examId,
              itemId: item.id,
              response,
              mode,
            })
          : await submitAndScoreText({
              examId,
              itemId: item.id,
              response,
              mode,
            });
      const scored = await waitForAttempt(attemptId, kind === "writing" ? 180000 : 60000);
      setResult(scored);
      if (scored.status === "failed") {
        setError(scored.error || "This answer could not be scored.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit your answer.");
    } finally {
      setBusy(false);
    }
  }

  async function startRecord() {
    setError(null);
    try {
      recorderRef.current = await startSpeakingRecorder();
      setRecording(true);
    } catch {
      setError("Microphone access is required to record this answer.");
    }
  }

  async function stopRecord() {
    if (!item || busy) return;
    const handle = recorderRef.current;
    recorderRef.current = null;
    setRecording(false);
    if (!handle) return;
    setBusy(true);
    try {
      const blob = await handle.stop();
      if (!blob.size) throw new Error("The recording was empty. Try again.");
      const attemptId = await submitSpeakingRecording({
        examId,
        itemId: item.id,
        blob,
        mode,
      });
      try {
        window.sessionStorage.setItem("linguatude_last_speaking_attempt", attemptId);
      } catch {
        /* ignore */
      }
      const scored = await waitForAttempt(attemptId, 180000);
      setResult(scored);
      if (scored.status === "failed") {
        setError(scored.error || "This recording could not be scored.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload the recording.");
    } finally {
      setBusy(false);
    }
  }

  const scores = result?.scores ?? null;
  const mcq = Boolean(item && isMcqType(item.type));
  const mcqMarked = Boolean(mcq && result && result.status === "scored");
  const mcqMark = mcqMarked ? mcqMarkFromScores(scores) : null;

  function goNext() {
    if (result && onFinished) onFinished(result);
    else void load();
  }

  return (
    <DashboardShell
      title={heading}
      contentBgClassName="bg-white"
      mainClassName="flex flex-1 flex-col px-4 py-5 sm:px-6 lg:px-[1cm]"
      headerLeft={
        <Link
          href={backHref}
          className="inline-flex size-10 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-[#E2E8F0]"
          aria-label="Back"
        >
          ←
        </Link>
      }
    >
      <div className={`mx-auto w-full max-w-3xl space-y-4 ${mcqMarked ? "pb-28" : "pb-10"}`}>
        {loading ? (
          <p className="text-sm text-[#64748B]">Loading your question…</p>
        ) : null}
        {error && item ? (
          <p className="rounded-xl border border-red-200 bg-[#FEF2F2] px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        {!item && !loading ? (
          <div className="mx-auto max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-5 text-center">
            <p className="text-base font-bold text-[#141B2B]">
              Your question couldn&apos;t be loaded
            </p>
            <p className="mt-2 text-sm leading-6 text-[#64748B]">
              Please check your internet connection and try again.
            </p>
          </div>
        ) : null}
        {item && (!result || mcqMarked) ? (
          <>
            <LiveItemBody
              item={item}
              examId={examId}
              answer={answer}
              onChange={setAnswer}
              disabled={busy || recording || mcqMarked}
              mark={mcqMark}
            />
            {kind === "speaking" ? (
              <div className="flex flex-wrap gap-3">
                {!recording ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void startRecord()}
                    className="inline-flex h-11 items-center rounded-xl bg-[#2b5ce6] px-5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {busy ? "Scoring…" : "Start recording"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void stopRecord()}
                    className="inline-flex h-11 items-center rounded-xl bg-[#DC2626] px-5 text-sm font-semibold text-white"
                  >
                    Stop and submit
                  </button>
                )}
              </div>
            ) : !mcqMarked ? (
              <button
                type="button"
                disabled={busy || !isAnswerComplete(item, answer)}
                onClick={() => void submitObjectiveOrWriting()}
                className="inline-flex h-11 items-center rounded-xl bg-[#2b5ce6] px-5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Marking…" : "Submit answer"}
              </button>
            ) : null}
          </>
        ) : null}
        {result && scores && !hideScore && !mcqMarked ? (
          <ScoreCard scores={scores} status={result.status} />
        ) : null}
        {result && !mcqMarked ? (
          <button
            type="button"
            onClick={goNext}
            className="inline-flex h-11 items-center rounded-xl border border-[#2b5ce6] px-5 text-sm font-semibold text-[#2b5ce6]"
          >
            {continueLabel ?? "Next question"}
          </button>
        ) : null}
        {mcqMark ? (
          <McqMarkPopup
            mark={mcqMark}
            nextLabel={continueLabel ?? "Next question"}
            onNext={goNext}
          />
        ) : null}
        {!item && !loading ? (
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex h-12 w-full max-w-md items-center justify-center rounded-xl bg-[#2563EB] text-sm font-bold text-white"
          >
            Try again
          </button>
        ) : null}
      </div>
    </DashboardShell>
  );
}

export function ScoreCard({
  scores,
  status,
}: {
  scores: Record<string, unknown>;
  status: string;
}) {
  const overall =
    typeof scores.overall === "number"
      ? scores.overall
      : typeof scores.score === "number"
        ? scores.score
        : null;
  const max = typeof scores.maxScore === "number" ? scores.maxScore : null;
  const explanation =
    typeof scores.explanation === "string" ? scores.explanation : null;
  const improvements = Array.isArray(scores.improvements)
    ? scores.improvements.filter((x): x is string => typeof x === "string")
    : [];
  const strengths = Array.isArray(scores.strengths)
    ? scores.strengths.filter((x): x is string => typeof x === "string")
    : [];

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
      <p className="text-sm font-bold text-[#141B2B]">
        {status === "failed" ? "Not scored" : "Marked"}
      </p>
      {overall != null ? (
        <p className="mt-2 text-2xl font-bold text-[#2b5ce6]">
          {overall}
          {max != null ? ` / ${max}` : ""}
        </p>
      ) : null}
      {typeof scores.correct === "boolean" ? (
        <p className="mt-1 text-sm text-[#475569]">
          {scores.correct ? "Correct" : "Not fully correct"}
        </p>
      ) : null}
      {explanation ? <p className="mt-2 text-sm text-[#334155]">{explanation}</p> : null}
      {strengths.length ? (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#166534]">
          {strengths.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      ) : null}
      {improvements.length ? (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#9A3412]">
          {improvements.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

/** Used by mock runner to load the server-chosen item. */
export async function loadMockItem(examId: string, itemId: string) {
  const item = await fetchExamItem(examId, itemId);
  if (item) item.examId = examId;
  return item;
}
