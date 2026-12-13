import { httpsCallable, type FunctionsError } from "firebase/functions";
import { functions } from "@/lib/firebase";

function callable<Req extends object | Record<string, never>, Res>(
  name: string,
) {
  return httpsCallable<Req, Res>(functions, name);
}

export function functionsErrorCode(err: unknown): string {
  if (typeof err === "object" && err !== null && "code" in err) {
    return String((err as FunctionsError).code);
  }
  return "";
}

export function functionsErrorDetails(err: unknown): unknown {
  if (typeof err === "object" && err !== null && "details" in err) {
    return (err as { details?: unknown }).details;
  }
  return undefined;
}

export function functionsErrorMessage(err: unknown): string {
  if (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as { message: unknown }).message === "string"
  ) {
    return (err as { message: string }).message
      .replace(/^Firebase:\s*/i, "")
      .replace(/\s*\([^)]*\)\s*$/, "")
      .trim();
  }
  return err instanceof Error ? err.message : "Something went wrong.";
}

/** Ensures Free entitlement exists for an exam workspace. */
export async function callEnsureEntitlement(examId: string) {
  const result = await callable<{ examId: string }, { created?: boolean; examId?: string }>(
    "ensureEntitlement",
  )({ examId });
  return result.data;
}

export async function callScoreTextAttempt(attemptId: string) {
  const result = await callable<{ attemptId: string }, Record<string, unknown>>(
    "scoreTextAttempt",
  )({ attemptId });
  return result.data;
}

export async function callScoreWritingAttempt(attemptId: string) {
  const result = await callable<{ attemptId: string }, Record<string, unknown>>(
    "scoreWritingAttempt",
  )({ attemptId });
  return result.data;
}

/** One-play speaking prompt audio for an attempt. */
export async function callIssueAudioPlayToken(attemptId: string) {
  const result = await callable<
    { attemptId: string },
    { url: string; expiresInSeconds?: number }
  >("issueAudioPlayToken")({ attemptId });
  return result.data;
}

/** One-play (or replayable) listening item audio. */
export async function callIssueItemAudio(examId: string, itemId: string) {
  const result = await callable<
    { examId: string; itemId: string },
    { url: string; expiresInSeconds?: number; replayable?: boolean }
  >("issueItemAudio")({ examId, itemId });
  return result.data;
}

/** TTS / cached question-read-aloud URL for speaking practice. */
export async function callGetQuestionAudio(examId: string, itemId: string) {
  const result = await callable<
    { examId: string; itemId: string },
    { url: string; expiresInSeconds?: number }
  >("getQuestionAudio")({ examId, itemId });
  return result.data;
}

export async function callGetNextItems(input: {
  examId: string;
  type: string;
  count?: number;
}) {
  const result = await callable<
    { examId: string; type: string; count?: number },
    { items: Array<Record<string, unknown>> }
  >("getNextItems")(input);
  return result.data;
}

export async function callRebuildPlan(examId: string) {
  const result = await callable<{ examId: string }, Record<string, unknown>>(
    "rebuildPlan",
  )({ examId });
  return result.data;
}

export async function callCreateMockSession(examId: string, kind: "quick" | "full") {
  const result = await callable<
    { examId: string; kind: "quick" | "full" },
    Record<string, unknown>
  >("createMockSession")({ examId, kind });
  return result.data;
}

export async function callAdvanceMockState(
  sessionId: string,
  action: string,
  payload?: Record<string, unknown>,
) {
  const result = await callable<
    { sessionId: string; action: string; payload?: Record<string, unknown> },
    Record<string, unknown>
  >("advanceMockState")({ sessionId, action, payload });
  return result.data;
}

export async function callFinalizeMock(sessionId: string) {
  const result = await callable<{ sessionId: string }, Record<string, unknown>>(
    "finalizeMock",
  )({ sessionId });
  return result.data;
}

export async function callRegisterDevice(input: {
  deviceId: string;
  name: string;
  platform: "ios" | "android" | "web" | "other";
  fcmToken?: string;
}) {
  const result = await callable<typeof input, { registered?: boolean; isNew?: boolean }>(
    "registerDevice",
  )(input);
  return result.data;
}

export async function callRemoveDevice(deviceId: string) {
  const result = await callable<{ deviceId: string }, { removed?: boolean }>(
    "removeDevice",
  )({ deviceId });
  return result.data;
}

export async function callDeleteAccount() {
  const result = await callable<Record<string, never>, { deleted?: boolean }>(
    "deleteAccount",
  )({});
  return result.data;
}

export async function callRequestDataExport() {
  const result = await callable<Record<string, never>, { sent?: boolean }>(
    "requestDataExport",
  )({});
  return result.data;
}

export async function callAskAyra(input: {
  messages: Array<{ role: "user" | "assistant"; text: string }>;
  examId?: string;
}) {
  const result = await callable<
    typeof input,
    { reply: string; remainingToday?: number }
  >("askAyra")(input);
  return result.data;
}

/** Admin-only. Do not call from learner UI. */
export async function callDebugSetEntitlement(input: {
  examId: string;
  state: string;
  plan?: string | null;
}) {
  const result = await callable<typeof input, Record<string, unknown>>(
    "debugSetEntitlement",
  )(input);
  return result.data;
}
