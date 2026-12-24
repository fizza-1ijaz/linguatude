import type { ExamItem } from "@/lib/diagnostic";
import { kindForType } from "@/lib/practice-catalog";

export type LiveAnswer = {
  selected: string[];
  answers: Record<string, string>;
  order: string[];
  text: string;
  words: number[];
  pasteDetected: boolean;
};

export function emptyAnswer(item: ExamItem | null): LiveAnswer {
  const paragraphs = maps(item?.payload.paragraphs);
  return {
    selected: [],
    answers: {},
    order: paragraphs.map((p) => String(p.id ?? p.label ?? "")).filter(Boolean),
    text: "",
    words: [],
    pasteDetected: false,
  };
}

export function maps(raw: unknown): Record<string, unknown>[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (e): e is Record<string, unknown> => typeof e === "object" && e !== null,
  );
}

export function optionsOf(payload: Record<string, unknown>): Array<{ id: string; text: string }> {
  const raw = payload.options ?? payload.summaries;
  return maps(raw).map((o, i) => ({
    id: String(o.id ?? i),
    text: String(o.text ?? ""),
  }));
}

function gapIds(text: string): string[] {
  const ids: string[] = [];
  const re = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) ids.push(m[1]);
  return ids;
}

export function answerIds(item: ExamItem): string[] {
  const p = item.payload;
  const type = item.type;
  if (type === "reading_matching_headings") {
    return maps(p.paragraphs).map((row) => String(row.label ?? ""));
  }
  if (type === "reading_tfng") return maps(p.statements).map((row) => String(row.id ?? ""));
  if (type === "reading_sentence_completion") {
    return maps(p.sentences).map((row) => String(row.id ?? ""));
  }
  if (type === "reading_short_answer") {
    return maps(p.questions).map((row) => String(row.id ?? ""));
  }
  if (type === "listening_note_completion") {
    return maps(p.notes).map((row) => String(row.id ?? ""));
  }
  if (type === "rw_fill_blanks") {
    return maps(p.gaps).map((g) => String(g.gap_id ?? ""));
  }
  if (type === "reading_fill_blanks") {
    return gapIds(String(p.text_with_gaps ?? ""));
  }
  if (type === "listening_fill_blanks") {
    return gapIds(String(p.transcript_with_gaps ?? ""));
  }
  return [];
}

const SINGLE = new Set([
  "reading_mcq_single",
  "listening_mcq_single",
  "mcq_single_r",
  "mcq_single_l",
  "highlight_correct_summary",
  "select_missing_word",
]);

const MULTI = new Set([
  "reading_mcq_multiple",
  "listening_mcq_multiple",
  "mcq_multiple_r",
  "mcq_multiple_l",
]);

const MCQ = new Set([
  "reading_mcq_single",
  "listening_mcq_single",
  "mcq_single_r",
  "mcq_single_l",
  "reading_mcq_multiple",
  "listening_mcq_multiple",
  "mcq_multiple_r",
  "mcq_multiple_l",
]);

export function isMcqType(type: string): boolean {
  return MCQ.has(type);
}

export type McqMark = {
  correctIds: string[];
  score: number;
  maxScore: number;
  correct: boolean;
};

export function mcqMarkFromScores(
  scores: Record<string, unknown> | null | undefined,
): McqMark {
  const correctIds = Array.isArray(scores?.correctIds)
    ? scores.correctIds.filter((id): id is string => typeof id === "string")
    : [];
  const score = typeof scores?.score === "number" ? scores.score : 0;
  const maxScore = typeof scores?.maxScore === "number" && scores.maxScore > 0
    ? scores.maxScore
    : 1;
  return {
    correctIds,
    score,
    maxScore,
    correct: scores?.correct === true || score >= maxScore,
  };
}

export function isAnswerComplete(item: ExamItem, answer: LiveAnswer): boolean {
  const type = item.type;
  if (kindForType(type) === "speaking") return true;
  if (kindForType(type) === "writing" || type === "write_from_dictation") {
    return answer.text.trim().length > 0;
  }
  if (SINGLE.has(type)) return answer.selected.length === 1;
  if (MULTI.has(type)) return answer.selected.length > 0;
  if (type === "highlight_incorrect_words") return true;
  if (type === "reorder_paragraphs") return answer.order.length > 0;
  const ids = answerIds(item);
  if (type === "reading_tfng") {
    return ids.length > 0 && ids.every((id) => Boolean(answer.answers[id]));
  }
  return ids.length > 0 && ids.every((id) => (answer.answers[id] ?? "").trim().length > 0);
}

export function buildResponse(item: ExamItem, answer: LiveAnswer): Record<string, unknown> {
  const type = item.type;
  if (kindForType(type) === "writing") {
    return { text: answer.text.trim(), pasteDetected: Boolean(answer.pasteDetected) };
  }
  if (type === "write_from_dictation") {
    return { text: answer.text.trim() };
  }
  if (SINGLE.has(type)) return { selected: answer.selected.slice(0, 1) };
  if (MULTI.has(type)) return { selected: [...answer.selected] };
  if (type === "highlight_incorrect_words") {
    return { selected: [...answer.words].sort((a, b) => a - b) };
  }
  if (type === "reorder_paragraphs") return { order: answer.order };
  return { answers: { ...answer.answers } };
}

export function promptText(item: ExamItem): string {
  const p = item.payload;
  if (typeof p.prompt === "string" && p.prompt.trim()) return p.prompt;
  if (typeof p.question === "string" && p.question.trim()) return p.question;
  if (typeof p.text === "string" && p.text.trim()) return p.text;
  if (Array.isArray(p.questions)) {
    return p.questions.filter((q) => typeof q === "string").join("\n");
  }
  return "";
}
