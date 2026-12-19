/** "What to work on" after a mock, matching the mobile review rules. */

export type MockReviewStatus = "scored" | "notAnswered" | "notScored";

export type MockSuggestion = { original: string; better: string };

export type MockReviewTask = {
  itemId: string;
  type: string;
  title: string;
  status: MockReviewStatus;
  score: number | null;
  maxScore: number | null;
  improvements: string[];
  suggestions: MockSuggestion[];
};

export type MockReviewPart = {
  key: string;
  title: string;
  tasks: MockReviewTask[];
};

export type MockReview = { parts: MockReviewPart[] };

function millis(value: unknown): number | null {
  if (typeof value === "number") return value;
  if (value && typeof value === "object" && "toMillis" in value) {
    const toMillis = (value as { toMillis?: unknown }).toMillis;
    if (typeof toMillis === "function") return Number(toMillis.call(value));
  }
  return null;
}

function strings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((x) => x.trim());
}

export function mockPartTitle(key: string | null | undefined): string {
  switch (key) {
    case "speaking_writing":
      return "Speaking & Writing";
    case "reading":
      return "Reading";
    case "listening":
      return "Listening";
    case "writing":
      return "Writing";
    case "speaking":
      return "Speaking";
    default:
      return key ?? "";
  }
}

export function mockTaskTitle(type: string): string {
  const words = type
    .replace(/([a-z])(\d)/g, "$1 $2")
    .split("_")
    .filter(Boolean);
  if (words.length === 0) return "Task";
  const text = words.join(" ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function isFullMarks(task: MockReviewTask): boolean {
  return (
    task.status === "scored" &&
    task.score != null &&
    task.maxScore != null &&
    task.maxScore > 0 &&
    task.score >= task.maxScore
  );
}

export function tasksToReview(part: MockReviewPart): MockReviewTask[] {
  return part.tasks.filter((task) => !isFullMarks(task));
}

export function buildMockReview(
  session: Record<string, unknown>,
  attempts: Record<string, unknown>[],
): MockReview {
  const refs = Array.isArray(session.itemRefs)
    ? session.itemRefs.filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null)
    : [];
  const parts = Array.isArray(session.parts)
    ? session.parts.filter((p): p is Record<string, unknown> => typeof p === "object" && p !== null)
    : [];

  const partOfItem = new Map<string, number>();
  for (const ref of refs) {
    if (typeof ref.itemId === "string" && typeof ref.part === "number") {
      partOfItem.set(ref.itemId, ref.part);
    }
  }

  const byItem = new Map<string, Record<string, unknown>>();
  for (const attempt of attempts) {
    const itemId = attempt.itemId;
    if (typeof itemId !== "string") continue;
    const partIndex = partOfItem.get(itemId);
    if (partIndex != null && partIndex < parts.length) {
      const ended = millis(parts[partIndex].endedAt);
      const created = millis(attempt.createdAt);
      if (ended != null && created != null && created > ended + 1000) continue;
    }
    const prev = byItem.get(itemId);
    if (!prev || (attempt.status === "scored" && prev.status !== "scored")) {
      byItem.set(itemId, attempt);
    }
  }

  const out: MockReviewPart[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const tasks: MockReviewTask[] = [];
    for (const ref of refs) {
      if (ref.part !== i) continue;
      const type = typeof ref.type === "string" ? ref.type : "";
      const itemId = typeof ref.itemId === "string" ? ref.itemId : "";
      const attempt = byItem.get(itemId);
      if (!attempt) {
        tasks.push({
          itemId,
          type,
          title: mockTaskTitle(type),
          status: "notAnswered",
          score: null,
          maxScore: null,
          improvements: [],
          suggestions: [],
        });
        continue;
      }
      const scores =
        attempt.scores && typeof attempt.scores === "object"
          ? (attempt.scores as Record<string, unknown>)
          : null;
      if (attempt.status !== "scored" || !scores) {
        tasks.push({
          itemId,
          type,
          title: mockTaskTitle(type),
          status: "notScored",
          score: null,
          maxScore: null,
          improvements: [],
          suggestions: [],
        });
        continue;
      }
      const suggestions: MockSuggestion[] = [];
      if (Array.isArray(scores.suggestions)) {
        for (const row of scores.suggestions) {
          if (
            row &&
            typeof row === "object" &&
            typeof (row as { original?: unknown }).original === "string" &&
            typeof (row as { better?: unknown }).better === "string"
          ) {
            const original = (row as { original: string }).original.trim();
            const better = (row as { better: string }).better.trim();
            if (original && better) suggestions.push({ original, better });
          }
        }
      }
      tasks.push({
        itemId,
        type,
        title: mockTaskTitle(type),
        status: "scored",
        score: typeof scores.score === "number" ? scores.score : null,
        maxScore: typeof scores.maxScore === "number" ? scores.maxScore : null,
        improvements: strings(scores.improvements),
        suggestions,
      });
    }
    const rawKey = parts[i].key;
    const key = typeof rawKey === "string" ? rawKey : "";
    out.push({ key, title: mockPartTitle(key), tasks });
  }
  return { parts: out };
}

export function skillResultLabel(value: unknown): string {
  if (typeof value === "number") return String(value);
  if (value && typeof value === "object") {
    const row = value as { value?: unknown; scored?: unknown };
    if (typeof row.value === "number") return String(row.value);
  }
  return "Not enough data";
}
