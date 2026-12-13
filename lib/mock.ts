import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import {
  callAdvanceMockState,
  callCreateMockSession,
  callFinalizeMock,
  functionsErrorCode,
  functionsErrorDetails,
  functionsErrorMessage,
} from "@/lib/functions-learning";

export class MockError extends Error {
  code: string;
  activeSessionId?: string;
  constructor(code: string, message: string, activeSessionId?: string) {
    super(message);
    this.name = "MockError";
    this.code = code;
    this.activeSessionId = activeSessionId;
  }
}

export type MockSessionView = {
  sessionId: string;
  examId: string;
  kind: "quick" | "full" | string;
  status: string;
  part: number;
  partKey: string | null;
  partCount: number;
  itemIndex: number;
  itemCount: number;
  currentItem: { itemId: string; type: string; part?: number } | null;
  nextPart: string | null;
  timers: Record<string, number | null>;
  breakUsed: boolean;
  startedAt: number | null;
  serverNowMs: number;
  parts?: Array<{ key: string; minutes: number; items: number }>;
  enteredProcessing?: boolean;
  result?: Record<string, unknown> | null;
};

function asSession(data: Record<string, unknown>): MockSessionView {
  const current = data.currentItem;
  return {
    sessionId: String(data.sessionId ?? ""),
    examId: String(data.examId ?? ""),
    kind: (data.kind as string) ?? "full",
    status: String(data.status ?? "setup"),
    part: Number(data.part ?? 0),
    partKey: typeof data.partKey === "string" ? data.partKey : null,
    partCount: Number(data.partCount ?? 0),
    itemIndex: Number(data.itemIndex ?? 0),
    itemCount: Number(data.itemCount ?? 0),
    currentItem:
      typeof current === "object" &&
      current !== null &&
      typeof (current as { itemId?: unknown }).itemId === "string"
        ? {
            itemId: String((current as { itemId: string }).itemId),
            type: String((current as { type?: string }).type ?? ""),
            part:
              typeof (current as { part?: unknown }).part === "number"
                ? (current as { part: number }).part
                : undefined,
          }
        : null,
    nextPart: typeof data.nextPart === "string" ? data.nextPart : null,
    timers:
      typeof data.timers === "object" && data.timers !== null
        ? (data.timers as Record<string, number | null>)
        : {},
    breakUsed: Boolean(data.breakUsed),
    startedAt: typeof data.startedAt === "number" ? data.startedAt : null,
    serverNowMs: Number(data.serverNowMs ?? Date.now()),
    parts: Array.isArray(data.parts)
      ? (data.parts as Array<{ key: string; minutes: number; items: number }>)
      : undefined,
    enteredProcessing: Boolean(data.enteredProcessing),
    result:
      typeof data.result === "object" && data.result !== null
        ? (data.result as Record<string, unknown>)
        : null,
  };
}

function rethrowMock(err: unknown): never {
  const details = functionsErrorDetails(err);
  const sessionId =
    typeof details === "object" &&
    details !== null &&
    typeof (details as { sessionId?: unknown }).sessionId === "string"
      ? (details as { sessionId: string }).sessionId
      : undefined;
  throw new MockError(
    functionsErrorCode(err) || "unknown",
    functionsErrorMessage(err),
    sessionId,
  );
}

export async function createMockSession(
  examId: string,
  kind: "quick" | "full",
): Promise<MockSessionView> {
  try {
    const data = await callCreateMockSession(examId, kind);
    return asSession(data);
  } catch (err) {
    rethrowMock(err);
  }
}

export async function advanceMockState(
  sessionId: string,
  action: string,
  payload?: Record<string, unknown>,
): Promise<MockSessionView> {
  try {
    const data = await callAdvanceMockState(sessionId, action, payload);
    return asSession(data);
  } catch (err) {
    rethrowMock(err);
  }
}

export async function finalizeMock(sessionId: string): Promise<Record<string, unknown>> {
  try {
    return await callFinalizeMock(sessionId);
  } catch (err) {
    rethrowMock(err);
  }
}

export async function findActiveMockSessionId(
  uid = auth.currentUser?.uid,
): Promise<string | null> {
  if (!uid) return null;
  const snap = await getDocs(
    query(collection(db, "sessions"), where("uid", "==", uid)),
  );
  for (const d of snap.docs) {
    const status = d.data().status;
    if (status === "in_part" || status === "between_parts") return d.id;
  }
  return null;
}

export function watchMockOutcome(
  sessionId: string,
  onNext: (outcome: { status: string; result: Record<string, unknown> | null }) => void,
): Unsubscribe {
  return onSnapshot(doc(db, "sessions", sessionId), (snap) => {
    const data = snap.data();
    if (!data) {
      onNext({ status: "missing", result: null });
      return;
    }
    onNext({
      status: String(data.status ?? "processing"),
      result:
        typeof data.result === "object" && data.result !== null
          ? (data.result as Record<string, unknown>)
          : null,
    });
  });
}

export type MockHistoryEntry = {
  sessionId: string;
  kind: string;
  overall: number | null;
  scale: string;
  finishedAt: Date | null;
};

export async function listMockHistory(
  uid = auth.currentUser?.uid,
): Promise<MockHistoryEntry[]> {
  if (!uid) return [];
  const snap = await getDocs(
    query(collection(db, "sessions"), where("uid", "==", uid)),
  );
  const out: MockHistoryEntry[] = [];
  for (const d of snap.docs) {
    const data = d.data();
    if (data.status !== "scored") continue;
    const result = data.result as Record<string, unknown> | undefined;
    const finished = data.finishedAt ?? data.scoredAt ?? data.updatedAt;
    out.push({
      sessionId: d.id,
      kind: String(data.kind ?? "full"),
      overall:
        typeof result?.overall === "number" ? (result.overall as number) : null,
      scale: typeof result?.scale === "string" ? (result.scale as string) : "band",
      finishedAt:
        finished && typeof finished.toDate === "function"
          ? finished.toDate()
          : null,
    });
  }
  out.sort(
    (a, b) =>
      (b.finishedAt?.getTime() ?? 0) - (a.finishedAt?.getTime() ?? 0),
  );
  return out;
}
