"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import { auth, db } from "@/lib/firebase";
import { finalizeMock, watchMockOutcome } from "@/lib/mock";
import {
  buildMockReview,
  skillResultLabel,
  tasksToReview,
  type MockReview,
} from "@/lib/mock-review";

const MOCK_SESSION_KEY = "linguatude_mock_session_id";

function sessionId(): string | null {
  try {
    return window.sessionStorage.getItem(MOCK_SESSION_KEY);
  } catch {
    return null;
  }
}

export function MockResultsLoadingLive() {
  const router = useRouter();
  const [status, setStatus] = useState("processing");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = sessionId();
    if (!id) {
      setError("No mock session to score.");
      return;
    }
    let stopped = false;
    void finalizeMock(id).catch((err) => {
      if (!stopped) {
        setError(err instanceof Error ? err.message : "Could not start scoring.");
      }
    });
    const unsub = watchMockOutcome(id, (outcome) => {
      setStatus(outcome.status);
      if (outcome.status === "scored") router.replace("/dashboard/mock/results");
    });
    return () => {
      stopped = true;
      unsub();
    };
  }, [router]);

  return (
    <DashboardShell title="Scoring your mock" contentBgClassName="bg-white">
      <div className="mx-auto max-w-xl space-y-3 px-4 py-10">
        <p className="text-sm text-[#334155]">
          Your answers are saved. Scoring status: {status}.
        </p>
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <Link href="/dashboard/mock" className="text-sm font-semibold text-[#2b5ce6]">
          Back to mock tests
        </Link>
      </div>
    </DashboardShell>
  );
}

export function MockResultsLive() {
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [review, setReview] = useState<MockReview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fromQuery =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("session")
        : null;
    const id = fromQuery || sessionId();
    if (id) {
      try {
        window.sessionStorage.setItem(MOCK_SESSION_KEY, id);
      } catch {
        /* ignore */
      }
    }
    const uid = auth.currentUser?.uid;
    if (!id || !uid) {
      setError("No scored mock is available.");
      return;
    }
    const unsub = watchMockOutcome(id, (outcome) => {
      if (outcome.status !== "scored" || !outcome.result) {
        setError(
          outcome.status === "scored"
            ? null
            : "Results are not ready yet.",
        );
      }
      setResult(outcome.result);
    });
    void (async () => {
      try {
        const [sessionSnap, attemptSnap] = await Promise.all([
          getDoc(doc(db, "sessions", id)),
          getDocs(
            query(
              collection(db, "attempts"),
              where("uid", "==", uid),
              where("sessionId", "==", id),
            ),
          ),
        ]);
        const session = sessionSnap.exists()
          ? (sessionSnap.data() as Record<string, unknown>)
          : {};
        setReview(
          buildMockReview(
            session,
            attemptSnap.docs.map((row) => row.data() as Record<string, unknown>),
          ),
        );
      } catch {
        setReview({ parts: [] });
      }
    })();
    return () => unsub();
  }, []);

  const overall = typeof result?.overall === "number" ? result.overall : null;
  const skills =
    result && typeof result.skills === "object" && result.skills
      ? (result.skills as Record<string, unknown>)
      : {};
  const reviewParts = review?.parts.filter((part) => tasksToReview(part).length > 0) ?? [];

  return (
    <DashboardShell title="Mock results" contentBgClassName="bg-white">
      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6">
        {error && !result ? <p className="text-sm text-[#64748B]">{error}</p> : null}
        <section className="rounded-2xl border border-[#E2E8F0] p-5">
          <p className="text-sm text-[#64748B]">Overall estimate</p>
          <p className="mt-1 text-3xl font-bold text-[#141B2B]">
            {overall == null ? "—" : overall}
          </p>
          <p className="mt-2 text-xs text-[#64748B]">
            Estimated by Linguatude from your practice performance. Not an official result.
          </p>
        </section>
        <section className="grid gap-3 sm:grid-cols-2">
          {Object.entries(skills).map(([skill, value]) => (
            <div key={skill} className="rounded-xl border border-[#E2E8F0] p-4">
              <p className="text-xs font-semibold uppercase text-[#64748B]">{skill}</p>
              <p className="mt-1 text-xl font-bold">{skillResultLabel(value)}</p>
            </div>
          ))}
        </section>
        <section className="rounded-2xl border border-[#E2E8F0] p-5">
          <h2 className="text-base font-bold text-[#141B2B]">What to work on</h2>
          {review == null ? (
            <p className="mt-2 text-sm text-[#64748B]">Loading the tasks from this test…</p>
          ) : reviewParts.length === 0 ? (
            <p className="mt-2 text-sm text-[#64748B]">
              No missed or unscored tasks were stored for this test.
            </p>
          ) : (
            <div className="mt-3 space-y-4">
              {reviewParts.map((part) => (
                <div key={part.key || part.title}>
                  <h3 className="text-sm font-semibold text-[#141B2B]">{part.title}</h3>
                  <ul className="mt-2 space-y-2">
                    {tasksToReview(part).map((task) => (
                      <li key={task.itemId || task.type} className="rounded-xl bg-[#F8FAFC] px-3 py-2 text-sm">
                        <p className="font-semibold text-[#141B2B]">{task.title}</p>
                        <p className="text-[#475569]">
                          {task.status === "notAnswered"
                            ? "Not answered."
                            : task.status === "notScored"
                              ? "Not scored yet."
                              : task.score != null && task.maxScore != null
                                ? `${task.score} / ${task.maxScore}`
                                : "Scored"}
                        </p>
                        {task.improvements[0] ? (
                          <p className="mt-1 text-[#475569]">{task.improvements[0]}</p>
                        ) : null}
                        {task.suggestions[0] ? (
                          <p className="mt-1 text-[#475569]">
                            “{task.suggestions[0].original}” → “{task.suggestions[0].better}”
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
        <Link href="/dashboard/mock" className="inline-flex text-sm font-semibold text-[#2b5ce6]">
          Back to mock tests
        </Link>
      </div>
    </DashboardShell>
  );
}
