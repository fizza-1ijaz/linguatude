"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import { LiveItemBody } from "@/app/components/dashboard/live-item-body";
import { McqMarkPopup } from "@/app/components/dashboard/mcq-mark-popup";
import { loadMockItem } from "@/app/components/dashboard/live-practice-screen";
import type { ExamItem } from "@/lib/diagnostic";
import {
  buildResponse,
  emptyAnswer,
  isAnswerComplete,
  isMcqType,
  mcqMarkFromScores,
  type LiveAnswer,
  type McqMark,
} from "@/lib/live-answer";
import { kindForType } from "@/lib/practice-catalog";
import {
  advanceMockState,
  findActiveMockSessionId,
  type MockSessionView,
} from "@/lib/mock";
import { saveMockWriting, submitAndScoreText, waitForAttempt } from "@/lib/attempts";
import {
  startSpeakingRecorder,
  submitSpeakingRecording,
  type RecorderHandle,
} from "@/lib/speaking-recorder";

const MOCK_SESSION_KEY = "linguatude_mock_session_id";

function remainingLabel(session: MockSessionView, now: number): string | null {
  const skew = session.serverNowMs - now;
  const end =
    session.timers.partEndsAt ??
    session.timers.itemEndsAt ??
    session.timers.betweenEndsAt ??
    null;
  if (typeof end !== "number") return null;
  const left = Math.max(0, end - (Date.now() + skew));
  const mins = Math.floor(left / 60000);
  const secs = Math.floor((left % 60000) / 1000);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function MockLiveRunner() {
  const router = useRouter();
  const [session, setSession] = useState<MockSessionView | null>(null);
  const [item, setItem] = useState<ExamItem | null>(null);
  const [answer, setAnswer] = useState<LiveAnswer>(emptyAnswer(null));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [clock, setClock] = useState("");
  const [itemLoading, setItemLoading] = useState(false);
  const [itemFailed, setItemFailed] = useState(false);
  const [itemAttempt, setItemAttempt] = useState(0);
  const recorderRef = useRef<RecorderHandle | null>(null);
  const loadedId = useRef<string | null>(null);
  const [mcqMark, setMcqMark] = useState<McqMark | null>(null);

  const refresh = useCallback(async (sessionId: string) => {
    const next = await advanceMockState(sessionId, "sync");
    setSession(next);
    return next;
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        let id: string | null = null;
        try {
          id = window.sessionStorage.getItem(MOCK_SESSION_KEY);
        } catch {
          id = null;
        }
        if (!id) id = await findActiveMockSessionId();
        if (!id) {
          setError("No mock test is in progress.");
          return;
        }
        window.sessionStorage.setItem(MOCK_SESSION_KEY, id);
        const next = await refresh(id);
        if (!cancelled && (next.status === "processing" || next.status === "handed_off")) {
          router.replace("/dashboard/mock/results-loading");
        }
        if (!cancelled && next.status === "scored") {
          router.replace("/dashboard/mock/results");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load the mock test.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refresh, router]);

  useEffect(() => {
    if (!session || session.status !== "in_part") return;
    const id = window.setInterval(() => {
      setClock(remainingLabel(session, Date.now()) ?? "");
    }, 1000);
    setClock(remainingLabel(session, Date.now()) ?? "");
    return () => window.clearInterval(id);
  }, [session]);

  useEffect(() => {
    const current = session?.currentItem;
    if (!session || session.status !== "in_part" || !current) {
      setItem(null);
      return;
    }
    const loadKey = `${current.itemId}:${itemAttempt}`;
    if (loadedId.current === loadKey) return;
    loadedId.current = loadKey;
    let cancelled = false;
    setItem(null);
    setItemFailed(false);
    setItemLoading(true);
    setError(null);
    void Promise.race([
      loadMockItem(session.examId, current.itemId),
      new Promise<null>((resolve) => {
        window.setTimeout(() => resolve(null), 10000);
      }),
    ])
      .then((loaded) => {
        if (cancelled) return;
        setItem(loaded);
        setAnswer(emptyAnswer(loaded));
        setMcqMark(null);
        setItemFailed(!loaded);
      })
      .catch(() => {
        if (!cancelled) {
          setItem(null);
          setItemFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) setItemLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [session, itemAttempt]);

  async function act(action: string) {
    if (!session || busy) return;
    setBusy(true);
    setError(null);
    try {
      const next = await advanceMockState(session.sessionId, action);
      setSession(next);
      loadedId.current = null;
      if (next.status === "processing" || next.status === "handed_off") {
        router.push("/dashboard/mock/results-loading");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the test.");
    } finally {
      setBusy(false);
    }
  }

  async function advanceAfterAnswer() {
    if (!session) return;
    const last = session.itemCount > 0 && session.itemIndex + 1 >= session.itemCount;
    const next = await advanceMockState(
      session.sessionId,
      last ? "end_part" : "next_item",
    );
    setSession(next);
    loadedId.current = null;
    if (next.status === "processing" || next.status === "handed_off") {
      router.push("/dashboard/mock/results-loading");
    }
  }

  async function submitCurrent() {
    if (!session || !item || busy) return;
    const kind = kindForType(item.type);
    if (kind !== "speaking" && !isAnswerComplete(item, answer)) return;
    setBusy(true);
    setError(null);
    try {
      if (kind === "speaking") {
        throw new Error("Record your answer before continuing.");
      }
      if (kind === "writing") {
        await saveMockWriting({
          examId: session.examId,
          itemId: item.id,
          sessionId: session.sessionId,
          response: buildResponse(item, answer),
        });
      } else {
        const attemptId = await submitAndScoreText({
          examId: session.examId,
          itemId: item.id,
          mode: "mock",
          sessionId: session.sessionId,
          response: buildResponse(item, answer),
        });
        if (isMcqType(item.type)) {
          const scored = await waitForAttempt(attemptId, 60000);
          if (scored.status === "failed") {
            throw new Error(scored.error || "This answer could not be scored.");
          }
          setMcqMark(mcqMarkFromScores(scored.scores));
          return;
        }
      }
      await advanceAfterAnswer();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this answer.");
    } finally {
      setBusy(false);
    }
  }

  async function startRecord() {
    try {
      recorderRef.current = await startSpeakingRecorder();
      setRecording(true);
    } catch {
      setError("Microphone access is required.");
    }
  }

  async function stopRecord() {
    if (!session || !item) return;
    const handle = recorderRef.current;
    recorderRef.current = null;
    setRecording(false);
    if (!handle) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await handle.stop();
      await submitSpeakingRecording({
        examId: session.examId,
        itemId: item.id,
        blob,
        mode: "mock",
        sessionId: session.sessionId,
      });
      await advanceAfterAnswer();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the recording.");
    } finally {
      setBusy(false);
    }
  }

  const kind = item ? kindForType(item.type) : null;

  return (
    <DashboardShell
      title="Mock test"
      hideHeader={false}
      contentBgClassName="bg-white"
      mainClassName="flex flex-1 flex-col px-4 py-5 sm:px-6"
    >
      <div className={`mx-auto w-full max-w-3xl space-y-4 ${mcqMark ? "pb-28" : "pb-10"}`}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#141B2B]">
            {session
              ? `${session.kind === "quick" ? "Quick" : "Full"} mock · ${session.partKey ?? session.status}`
              : "Loading test…"}
          </p>
          {clock ? (
            <p className="text-sm font-bold tabular-nums text-[#2b5ce6]">{clock}</p>
          ) : null}
        </div>
        {session?.status === "in_part" ? (
          <p className="text-xs text-[#64748B]">
            Question {Math.min(session.itemIndex + 1, session.itemCount || 1)} of{" "}
            {session.itemCount || "—"}
          </p>
        ) : null}
        {error ? (
          <p className="rounded-xl border border-red-200 bg-[#FEF2F2] px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        {session?.status === "setup" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void act("start")}
            className="inline-flex h-11 items-center rounded-xl bg-[#2b5ce6] px-5 text-sm font-semibold text-white"
          >
            Start test
          </button>
        ) : null}

        {session?.status === "between_parts" ? (
          <div className="space-y-3 rounded-2xl border border-[#E2E8F0] p-4">
            <p className="text-sm text-[#334155]">
              This part is finished.
              {session.nextPart ? ` Next: ${session.nextPart}.` : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void act("start_part")}
                className="inline-flex h-10 items-center rounded-lg bg-[#2b5ce6] px-4 text-sm font-semibold text-white"
              >
                Start next part
              </button>
              {!session.breakUsed && typeof session.timers.betweenEndsAt === "number" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void act("take_break")}
                  className="inline-flex h-10 items-center rounded-lg border border-[#E2E8F0] px-4 text-sm font-semibold"
                >
                  Take a break
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {session?.status === "in_part" && itemLoading ? (
          <p className="text-sm text-[#64748B]">Loading your question…</p>
        ) : null}

        {session?.status === "in_part" && itemFailed && !itemLoading ? (
          <div className="mx-auto max-w-md space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 text-center">
            <p className="text-base font-bold text-[#141B2B]">
              Your question couldn&apos;t be loaded
            </p>
            <p className="text-sm leading-6 text-[#64748B]">
              Please check your internet connection and try again.
            </p>
            <button
              type="button"
              onClick={() => setItemAttempt((n) => n + 1)}
              className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#2563EB] text-sm font-bold text-white"
            >
              Try again
            </button>
          </div>
        ) : null}

        {session?.status === "in_part" && item ? (
          <>
            <LiveItemBody
              item={item}
              examId={session.examId}
              answer={answer}
              onChange={setAnswer}
              mock
              disabled={busy || recording || Boolean(mcqMark)}
              mark={mcqMark}
            />
            {kind === "speaking" ? (
              !recording ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void startRecord()}
                  className="inline-flex h-11 items-center rounded-xl bg-[#2b5ce6] px-5 text-sm font-semibold text-white"
                >
                  Start recording
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void stopRecord()}
                  className="inline-flex h-11 items-center rounded-xl bg-[#DC2626] px-5 text-sm font-semibold text-white"
                >
                  Stop and save
                </button>
              )
            ) : !mcqMark ? (
              <button
                type="button"
                disabled={busy || !isAnswerComplete(item, answer)}
                onClick={() => void submitCurrent()}
                className="inline-flex h-11 items-center rounded-xl bg-[#2b5ce6] px-5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Saving…" : "Save and continue"}
              </button>
            ) : null}
          </>
        ) : null}
        {mcqMark ? (
          <McqMarkPopup
            mark={mcqMark}
            nextLabel="Next question"
            onNext={() => {
              setMcqMark(null);
              void advanceAfterAnswer();
            }}
          />
        ) : null}

        {!session && !error ? (
          <Link href="/dashboard/mock" className="text-sm font-semibold text-[#2b5ce6]">
            Back to mock tests
          </Link>
        ) : null}
      </div>
    </DashboardShell>
  );
}
