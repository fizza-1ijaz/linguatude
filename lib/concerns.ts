import {
  addDoc,
  collection,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { queueTaskTitle } from "@/lib/practice-catalog";

export const CONCERN_MAX_DETAILS = 2000;

export type ConcernAttempt = {
  id: string;
  label: string;
  examId: string;
};

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function cut(value: string, max: number): string {
  if (value.length <= max) return value;
  const half = (value.charCodeAt(max - 1) & 0xfc00) === 0xd800;
  return value.slice(0, half ? max - 1 : max);
}

export function ayraReport(input: {
  reason: string;
  reply: string;
  question?: string;
}): string {
  return cut(
    [
      `Ayra reply reported: ${input.reason}`,
      input.question ? `Learner: ${cut(input.question, 500)}` : null,
      `Ayra: ${input.reply}`,
    ]
      .filter(Boolean)
      .join("\n\n"),
    CONCERN_MAX_DETAILS,
  );
}

function typeOf(data: Record<string, unknown>): string | null {
  const own = data.type ?? data.itemType;
  if (typeof own === "string" && own) return own;
  const rawId = data.itemId;
  if (typeof rawId !== "string" || !rawId) return null;
  let id = rawId.replace(/^diag_/, "");
  id = id.replace(/^(pte|ielts_ac|ielts_gt)_/, "");
  id = id.replace(/_[0-9a-f]{6,}$/, "");
  if (!/^[a-z][a-z0-9_]*[a-z0-9]$/.test(id) || id.length > 40) return null;
  return id;
}

export function concernLabel(
  data: Record<string, unknown>,
  when: Date | null,
): string {
  const mode =
    data.mode === "mock"
      ? "Mock test"
      : data.mode === "exam"
        ? "Timed attempt"
        : data.mode === "diagnostic"
          ? "Diagnostic"
          : "Practice attempt";
  const parts = [mode];
  const type = typeOf(data);
  if (type) parts.push(queueTaskTitle(type, ""));
  if (when) {
    const h = when.getHours() % 12 === 0 ? 12 : when.getHours() % 12;
    const m = when.getMinutes().toString().padStart(2, "0");
    parts.push(
      `${when.getDate()} ${MONTHS[when.getMonth()]}, ${h}:${m} ${
        when.getHours() < 12 ? "AM" : "PM"
      }`,
    );
  }
  return parts.join(" · ");
}

export async function recentConcernAttempts(
  uid: string,
  max = 10,
): Promise<ConcernAttempt[]> {
  const snap = await getDocs(
    query(collection(db, "attempts"), where("uid", "==", uid), limit(50)),
  );
  const rows: Array<{ at: number; attempt: ConcernAttempt }> = [];
  for (const docSnap of snap.docs) {
    const data = docSnap.data() as Record<string, unknown>;
    const created = data.createdAt;
    const when =
      created &&
      typeof created === "object" &&
      "toDate" in created &&
      typeof (created as { toDate?: unknown }).toDate === "function"
        ? (created as { toDate: () => Date }).toDate()
        : null;
    rows.push({
      at: when?.getTime() ?? 0,
      attempt: {
        id: docSnap.id,
        label: concernLabel(data, when),
        examId: typeof data.examId === "string" ? data.examId : "",
      },
    });
  }
  rows.sort((a, b) => b.at - a.at);
  const seen = new Map<string, number>();
  return rows.slice(0, max).map((row) => {
    const n = (seen.get(row.attempt.label) ?? 0) + 1;
    seen.set(row.attempt.label, n);
    return n === 1
      ? row.attempt
      : { ...row.attempt, label: `${row.attempt.label} (${n})` };
  });
}

export async function submitConcern(input: {
  uid: string;
  examId: string;
  type: string;
  details: string;
  attemptId?: string | null;
  attemptLabel?: string | null;
}): Promise<void> {
  await addDoc(collection(db, "reviewTickets"), {
    uid: input.uid,
    examId: input.examId,
    attemptId: input.attemptId ?? null,
    attemptLabel: input.attemptLabel ?? null,
    type: input.type,
    details: input.details.trim().slice(0, CONCERN_MAX_DETAILS),
    status: "open",
    createdAt: serverTimestamp(),
  });
}
