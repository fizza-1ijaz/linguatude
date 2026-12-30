import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { ref, uploadBytes } from "firebase/storage";
import { auth, db, storage } from "@/lib/firebase";
import {
  callIssueAudioPlayToken,
  callScoreTextAttempt,
  callScoreWritingAttempt,
} from "@/lib/functions-learning";

export type AttemptDoc = {
  uid: string;
  examId: string;
  itemId: string;
  mode: string;
  sessionId?: string;
  response: Record<string, unknown>;
  status: string;
  scores?: Record<string, unknown>;
  createdAt?: unknown;
  scoredAt?: unknown;
  error?: string;
};

export function newAttemptId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `att_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function createAttempt(input: {
  attemptId?: string;
  examId: string;
  itemId: string;
  mode: string;
  response: Record<string, unknown>;
  sessionId?: string;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("You must be signed in!");
  const attemptId = input.attemptId ?? newAttemptId();
  await setDoc(doc(db, "attempts", attemptId), {
    uid: user.uid,
    examId: input.examId,
    itemId: input.itemId,
    mode: input.mode,
    ...(input.sessionId ? { sessionId: input.sessionId } : {}),
    response: input.response,
    status: "created",
    createdAt: serverTimestamp(),
  });
  return attemptId;
}

export function watchAttempt(
  attemptId: string,
  onNext: (attempt: AttemptDoc | null) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, "attempts", attemptId),
    (snap) => {
      onNext(snap.exists() ? (snap.data() as AttemptDoc) : null);
    },
    () => onNext(null),
  );
}

/** Create + score an objective (reading/listening) attempt. */
export async function submitAndScoreText(input: {
  examId: string;
  itemId: string;
  mode?: string;
  sessionId?: string;
  response: Record<string, unknown>;
}): Promise<string> {
  const attemptId = await createAttempt({
    examId: input.examId,
    itemId: input.itemId,
    mode: input.mode ?? "practice",
    sessionId: input.sessionId,
    response: input.response,
  });
  await callScoreTextAttempt(attemptId);
  return attemptId;
}

/** Wait until an attempt is scored or failed. */
export function waitForAttempt(
  attemptId: string,
  timeoutMs = 120000,
): Promise<AttemptDoc> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      unsub();
      reject(new Error("Scoring is taking longer than expected. Check Progress later."));
    }, timeoutMs);
    const unsub = watchAttempt(attemptId, (attempt) => {
      if (!attempt) return;
      if (attempt.status === "scored" || attempt.status === "failed") {
        clearTimeout(timer);
        unsub();
        resolve(attempt);
      }
    });
  });
}

/** Create + score a writing attempt (AI allowance). */
export async function submitAndScoreWriting(input: {
  examId: string;
  itemId: string;
  mode?: string;
  sessionId?: string;
  response: Record<string, unknown>;
}): Promise<string> {
  const { requireAiConsent } = await import("@/lib/ai-consent");
  await requireAiConsent();
  const attemptId = await createAttempt({
    examId: input.examId,
    itemId: input.itemId,
    mode: input.mode ?? "practice",
    sessionId: input.sessionId,
    response: input.response,
  });
  await callScoreWritingAttempt(attemptId);
  const { recordWebFreeCreditUse } = await import("@/lib/free-credits");
  await recordWebFreeCreditUse();
  return attemptId;
}

/** Mock writing: save the answer, then mark on the server without blocking the test. */
export async function saveMockWriting(input: {
  examId: string;
  itemId: string;
  sessionId: string;
  response: Record<string, unknown>;
}): Promise<string> {
  const { requireAiConsent } = await import("@/lib/ai-consent");
  await requireAiConsent();
  const attemptId = await createAttempt({
    examId: input.examId,
    itemId: input.itemId,
    mode: "mock",
    sessionId: input.sessionId,
    response: input.response,
  });
  void callScoreWritingAttempt(attemptId).catch((err) => {
    console.warn("mock writing marking:", err);
  });
  const { recordWebFreeCreditUse } = await import("@/lib/free-credits");
  await recordWebFreeCreditUse();
  return attemptId;
}

/**
 * Speaking: create empty attempt, then upload WAV/webm to
 * `audio/{uid}/{attemptId}.*`. Client does NOT patch the attempt —
 * `onAudioUploaded` queues scoring (mobile parity).
 */
export async function createSpeakingAttempt(input: {
  examId: string;
  itemId: string;
  mode?: string;
  sessionId?: string;
}): Promise<string> {
  if (input.mode === "diagnostic") {
    throw new Error("Use diagnostic submitSpeaking for diagnostic mode.");
  }
  return createAttempt({
    examId: input.examId,
    itemId: input.itemId,
    mode: input.mode ?? "practice",
    sessionId: input.sessionId,
    response: {},
  });
}

export async function uploadSpeakingAudioForAttempt(
  attemptId: string,
  blob: Blob,
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("You must be signed in.");
  const ext = blob.type.includes("wav") ? "wav" : "webm";
  const path = `audio/${user.uid}/${attemptId}.${ext}`;
  await uploadBytes(ref(storage, path), blob, {
    contentType: blob.type || `audio/${ext}`,
  });
  return path;
}

export async function issueSpeakingPromptAudio(attemptId: string): Promise<{
  url: string;
  expiresInSeconds: number;
} | null> {
  try {
    const data = await callIssueAudioPlayToken(attemptId);
    if (!data.url) return null;
    return {
      url: data.url,
      expiresInSeconds: data.expiresInSeconds ?? 60,
    };
  } catch (err) {
    console.warn("issueSpeakingPromptAudio:", err);
    return null;
  }
}
