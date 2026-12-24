"use client";

import { useEffect, useRef, useState } from "react";
import type { ExamItem } from "@/lib/diagnostic";
import {
  answerIds,
  maps,
  optionsOf,
  type LiveAnswer,
  type McqMark,
} from "@/lib/live-answer";
import { loadItemImage } from "@/lib/item-media";
import { issueItemAudio } from "@/lib/items";
import { needsItemAudio } from "@/lib/practice-catalog";
import { placeChart } from "@/lib/chart-prompt";

export function LiveItemBody({
  item,
  examId,
  answer,
  onChange,
  mock,
  disabled,
  mark,
}: {
  item: ExamItem;
  examId: string;
  answer: LiveAnswer;
  onChange: (next: LiveAnswer) => void;
  mock?: boolean;
  disabled?: boolean;
  mark?: McqMark | null;
}) {
  const payload = item.payload;
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [imageAttempt, setImageAttempt] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setViewerOpen(false);
    setImageUrl(null);
    setImageFailed(false);
    void loadItemImage(payload).then((result) => {
      if (cancelled) return;
      setImageUrl(result.url);
      setImageFailed(result.failed);
    });
    return () => {
      cancelled = true;
    };
  }, [item.id, payload, imageAttempt]);

  return (
    <div className="space-y-4">
      {needsItemAudio(item.type) ? (
        <ItemAudio examId={examId} itemId={item.id} mock={mock} />
      ) : null}
      {imageFailed ? (
        <button
          type="button"
          onClick={() => setImageAttempt((n) => n + 1)}
          className="w-full rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#B91C1C]"
        >
          The picture could not be loaded. Tap to try again.
        </button>
      ) : null}
      {imageUrl ? (
        <button
          type="button"
          onClick={() => setViewerOpen(true)}
          className="block w-full rounded-xl border border-[#E2E8F0] bg-white p-1 text-left"
          aria-label="Chart. Tap to enlarge"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="Question image"
            className="max-h-[28rem] w-full object-contain"
          />
          <span className="block px-2 py-1 text-center text-xs font-semibold text-[#2b5ce6]">
            Tap to expand image
          </span>
        </button>
      ) : null}
      {viewerOpen && imageUrl ? (
        <ChartViewer url={imageUrl} onClose={() => setViewerOpen(false)} />
      ) : null}
      <Prompt item={item} chartShown={Boolean(imageUrl)} />
      <AnswerFields
        item={item}
        answer={answer}
        onChange={onChange}
        disabled={disabled}
        mark={mark}
      />
    </div>
  );
}

function ChartViewer({ url, onClose }: { url: string; onClose: () => void }) {
  const [scale, setScale] = useState(1);
  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-white">
      <div className="flex items-center justify-between gap-3 px-4 py-2">
        <p className="text-sm font-medium text-[#64748B]">
          Scroll or pinch to zoom
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex h-9 items-center rounded-lg border border-[#E2E8F0] px-3 text-sm font-semibold"
            onClick={() => setScale((s) => Math.min(5, s + 0.5))}
          >
            Zoom in
          </button>
          <button
            type="button"
            className="inline-flex h-9 items-center rounded-lg border border-[#E2E8F0] px-3 text-sm font-semibold"
            onClick={() => setScale(1)}
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-10 items-center justify-center rounded-full text-[#0F172A]"
            aria-label="Close"
          >
            ×
          </button>
        </div>
      </div>
      <div
        className="min-h-0 flex-1 overflow-auto p-3"
        onWheel={(e) => {
          if (!e.ctrlKey && Math.abs(e.deltaY) < 1) return;
          setScale((s) => Math.min(5, Math.max(1, s + (e.deltaY < 0 ? 0.15 : -0.15))));
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt="Question image, enlarged"
          className="mx-auto max-w-none"
          style={{ width: `${scale * 100}%` }}
        />
      </div>
    </div>
  );
}

function Prompt({ item, chartShown }: { item: ExamItem; chartShown: boolean }) {
  const p = item.payload;
  const paragraphs = maps(p.paragraphs);
  const passage =
    (typeof p.stimulus === "string" && p.stimulus) ||
    (typeof p.passage === "string" && p.passage) ||
    "";
  const title = typeof p.passageTitle === "string" ? p.passageTitle : "";
  const instruction = typeof p.instruction === "string" ? p.instruction : "";
  const questions = Array.isArray(p.questions)
    ? p.questions.filter((q): q is string => typeof q === "string")
    : [];

  return (
    <div className="space-y-3">
      {title ? <h2 className="text-lg font-bold text-[#141B2B]">{title}</h2> : null}
      {instruction ? (
        <p className="text-sm font-medium text-[#475569]">{instruction}</p>
      ) : null}
      {passage ? (
        <p className="whitespace-pre-wrap text-sm leading-7 text-[#1E293B]">{passage}</p>
      ) : null}
      {paragraphs.length && item.type !== "reorder_paragraphs" ? (
        <div className="space-y-3">
          {paragraphs.map((para) => (
            <p key={String(para.label ?? para.id)} className="text-sm leading-7 text-[#1E293B]">
              <span className="mr-2 font-bold">{String(para.label ?? para.id ?? "")}</span>
              {String(para.text ?? "")}
            </p>
          ))}
        </div>
      ) : null}
      {typeof p.text === "string" && item.type === "read_aloud" ? (
        <p className="text-base leading-8 text-[#141B2B]">{p.text}</p>
      ) : null}
      {typeof p.prompt === "string" ? (
        <p className="whitespace-pre-wrap text-sm leading-7 text-[#1E293B]">
          {item.type === "writing_task1" && chartShown
            ? placeChart(p.prompt, "above")
            : p.prompt}
        </p>
      ) : null}
      {typeof p.question === "string" ? (
        <p className="text-base font-semibold text-[#141B2B]">{p.question}</p>
      ) : null}
      {questions.length ? (
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-[#1E293B]">
          {questions.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ol>
      ) : null}
      {Array.isArray(p.points) ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-[#475569]">
          {p.points.filter((x): x is string => typeof x === "string").map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function AnswerFields({
  item,
  answer,
  onChange,
  disabled,
  mark,
}: {
  item: ExamItem;
  answer: LiveAnswer;
  onChange: (next: LiveAnswer) => void;
  disabled?: boolean;
  mark?: McqMark | null;
}) {
  const type = item.type;
  const p = item.payload;
  const pasteRef = useRef(false);

  useEffect(() => {
    pasteRef.current = Boolean(answer.pasteDetected);
  }, [item.id, answer.pasteDetected]);

  if (
    type === "essay" ||
    type === "summarize_written_text" ||
    type === "summarize_spoken_text" ||
    type === "writing_task1" ||
    type === "writing_task2" ||
    type === "write_from_dictation"
  ) {
    return (
      <textarea
        value={answer.text}
        disabled={disabled}
        onChange={(e) =>
          onChange({
            ...answer,
            text: e.target.value,
            pasteDetected: pasteRef.current || answer.pasteDetected,
          })
        }
        onPaste={() => {
          pasteRef.current = true;
          onChange({ ...answer, pasteDetected: true });
        }}
        rows={type === "write_from_dictation" ? 3 : 12}
        placeholder="Type your answer"
        className="w-full rounded-xl border border-[#E2E8F0] px-4 py-3 text-sm leading-6 outline-none focus:border-[#2b5ce6]"
      />
    );
  }

  const options = optionsOf(p);
  const single =
    type.includes("mcq_single") ||
    type === "highlight_correct_summary" ||
    type === "select_missing_word";
  const multi = type.includes("mcq_multiple");

  if ((single || multi) && options.length) {
    return (
      <ul className="space-y-2">
        {options.map((opt) => {
          const on = answer.selected.includes(opt.id);
          const right = Boolean(mark?.correctIds.includes(opt.id));
          const marked = Boolean(mark);
          return (
            <li key={opt.id}>
              <button
                type="button"
                disabled={disabled || marked}
                onClick={() => {
                  if (single) onChange({ ...answer, selected: [opt.id] });
                  else {
                    const next = on
                      ? answer.selected.filter((id) => id !== opt.id)
                      : [...answer.selected, opt.id];
                    onChange({ ...answer, selected: next });
                  }
                }}
                className={`w-full rounded-xl border-2 px-4 py-3 text-left text-sm ${
                  marked
                    ? right
                      ? "border-[#16A34A] bg-[#F0FDF4] font-semibold text-[#166534]"
                      : on
                        ? "border-[#DC2626] bg-[#FEF2F2] font-semibold text-[#991B1B]"
                        : "border-[#E2E8F0] bg-white text-[#141B2B]"
                    : on
                      ? "border-[#2b5ce6] bg-[#EFF6FF] font-semibold text-[#1D4ED8]"
                      : "border-[#E2E8F0] bg-white text-[#141B2B]"
                }`}
              >
                <span className="mr-2 font-bold uppercase">{opt.id}.</span>
                {opt.text}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  if (type === "reorder_paragraphs") {
    const byId = new Map(
      maps(p.paragraphs).map((row) => [String(row.id ?? ""), String(row.text ?? "")]),
    );
    return (
      <ol className="space-y-2">
        {answer.order.map((id, index) => (
          <li
            key={id}
            className="flex items-start gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3"
          >
            <span className="mt-1 text-xs font-bold text-[#64748B]">{index + 1}</span>
            <p className="min-w-0 flex-1 text-sm leading-6">{byId.get(id)}</p>
            <span className="flex flex-col gap-1">
              <button
                type="button"
                disabled={disabled || index === 0}
                onClick={() => {
                  const order = [...answer.order];
                  [order[index - 1], order[index]] = [order[index], order[index - 1]];
                  onChange({ ...answer, order });
                }}
                className="rounded border border-[#E2E8F0] px-2 text-xs"
              >
                Up
              </button>
              <button
                type="button"
                disabled={disabled || index === answer.order.length - 1}
                onClick={() => {
                  const order = [...answer.order];
                  [order[index + 1], order[index]] = [order[index], order[index + 1]];
                  onChange({ ...answer, order });
                }}
                className="rounded border border-[#E2E8F0] px-2 text-xs"
              >
                Down
              </button>
            </span>
          </li>
        ))}
      </ol>
    );
  }

  if (type === "rw_fill_blanks") {
    return (
      <div className="space-y-3">
        <GapText text={String(p.text_with_gaps ?? "")} />
        {maps(p.gaps).map((gap) => {
          const id = String(gap.gap_id ?? "");
          const opts = Array.isArray(gap.options)
            ? gap.options.filter((o): o is string => typeof o === "string")
            : [];
          return (
            <label key={id} className="block text-sm">
              <span className="font-semibold">{id}</span>
              <select
                disabled={disabled}
                value={answer.answers[id] ?? ""}
                onChange={(e) =>
                  onChange({
                    ...answer,
                    answers: { ...answer.answers, [id]: e.target.value },
                  })
                }
                className="mt-1 h-11 w-full rounded-lg border border-[#E2E8F0] px-3"
              >
                <option value="">Choose a word</option>
                {opts.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
      </div>
    );
  }

  if (type === "reading_fill_blanks" || type === "listening_fill_blanks") {
    const text =
      type === "reading_fill_blanks"
        ? String(p.text_with_gaps ?? "")
        : String(p.transcript_with_gaps ?? "");
    const pool = Array.isArray(p.word_pool)
      ? p.word_pool.filter((w): w is string => typeof w === "string")
      : [];
    return (
      <div className="space-y-3">
        <GapText text={text} />
        {pool.length ? (
          <p className="text-sm text-[#475569]">Word bank: {pool.join(", ")}</p>
        ) : null}
        {answerIds(item).map((id) => (
          <label key={id} className="block text-sm">
            <span className="font-semibold">{id}</span>
            <input
              disabled={disabled}
              value={answer.answers[id] ?? ""}
              onChange={(e) =>
                onChange({
                  ...answer,
                  answers: { ...answer.answers, [id]: e.target.value },
                })
              }
              className="mt-1 h-11 w-full rounded-lg border border-[#E2E8F0] px-3"
            />
          </label>
        ))}
      </div>
    );
  }

  if (type === "highlight_incorrect_words") {
    const words = maps(p.displayed_transcript);
    return (
      <p className="flex flex-wrap gap-1 text-base leading-8">
        {words.map((row) => {
          const index = Number(row.word_index);
          const on = answer.words.includes(index);
          return (
            <button
              key={index}
              type="button"
              disabled={disabled}
              onClick={() => {
                const next = on
                  ? answer.words.filter((n) => n !== index)
                  : [...answer.words, index];
                onChange({ ...answer, words: next });
              }}
              className={`rounded px-1 ${on ? "bg-[#FEE2E2] font-semibold text-[#B91C1C]" : ""}`}
            >
              {String(row.word ?? "")}
            </button>
          );
        })}
      </p>
    );
  }

  if (type === "reading_tfng") {
    return (
      <div className="space-y-3">
        {maps(p.statements).map((row) => {
          const id = String(row.id ?? "");
          return (
            <div key={id} className="rounded-xl border border-[#E2E8F0] p-3">
              <p className="text-sm text-[#141B2B]">{String(row.text ?? "")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["true", "false", "not_given"] as const).map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...answer,
                        answers: { ...answer.answers, [id]: choice },
                      })
                    }
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      answer.answers[id] === choice
                        ? "border-[#2b5ce6] bg-[#EFF6FF] text-[#1D4ED8]"
                        : "border-[#E2E8F0]"
                    }`}
                  >
                    {choice === "not_given" ? "Not Given" : choice}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (type === "reading_matching_headings") {
    const headings = maps(p.headings);
    return (
      <div className="space-y-3">
        <ul className="space-y-1 text-sm text-[#334155]">
          {headings.map((h) => (
            <li key={String(h.id)}>
              <span className="font-bold">{String(h.id)}.</span> {String(h.text ?? "")}
            </li>
          ))}
        </ul>
        {maps(p.paragraphs).map((para) => {
          const id = String(para.label ?? "");
          return (
            <label key={id} className="block text-sm">
              Paragraph {id}
              <select
                disabled={disabled}
                value={answer.answers[id] ?? ""}
                onChange={(e) =>
                  onChange({
                    ...answer,
                    answers: { ...answer.answers, [id]: e.target.value },
                  })
                }
                className="mt-1 h-11 w-full rounded-lg border border-[#E2E8F0] px-3"
              >
                <option value="">Choose a heading</option>
                {headings.map((h) => (
                  <option key={String(h.id)} value={String(h.id)}>
                    {String(h.id)} — {String(h.text ?? "")}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
      </div>
    );
  }

  const list =
    type === "reading_sentence_completion"
      ? maps(p.sentences)
      : type === "reading_short_answer"
        ? maps(p.questions)
        : type === "listening_note_completion"
          ? maps(p.notes)
          : [];

  if (list.length) {
    return (
      <div className="space-y-3">
        {typeof p.title === "string" ? (
          <p className="text-sm font-bold">{p.title}</p>
        ) : null}
        {list.map((row) => {
          const id = String(row.id ?? "");
          return (
            <label key={id} className="block text-sm">
              <span className="text-[#141B2B]">
                {String(row.text ?? "").replace(/\{\{\s*[A-Za-z0-9_]+\s*\}\}/g, "______")}
              </span>
              <input
                disabled={disabled}
                value={answer.answers[id] ?? ""}
                onChange={(e) =>
                  onChange({
                    ...answer,
                    answers: { ...answer.answers, [id]: e.target.value },
                  })
                }
                className="mt-1 h-11 w-full rounded-lg border border-[#E2E8F0] px-3"
              />
            </label>
          );
        })}
      </div>
    );
  }

  return null;
}

function GapText({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-wrap text-sm leading-7 text-[#1E293B]">
      {text.replace(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g, " ______ ")}
    </p>
  );
}

function ItemAudio({
  examId,
  itemId,
  mock,
}: {
  examId: string;
  itemId: string;
  mock?: boolean;
}) {
  const [status, setStatus] = useState("idle");
  const [url, setUrl] = useState<string | null>(null);

  async function play() {
    if (status === "loading" || status === "playing") return;
    setStatus("loading");
    const result = await issueItemAudio(examId, itemId);
    if (result.status === "alreadyPlayed") {
      setStatus("played");
      return;
    }
    if (result.status !== "ok") {
      setStatus("unavailable");
      return;
    }
    setUrl(result.url);
    if (result.replayable && !mock) {
      setStatus("controls");
      return;
    }
    setStatus("playing");
  }

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
      {status === "controls" && url ? (
        <audio controls src={url} className="w-full" />
      ) : status === "playing" && url ? (
        <audio
          autoPlay
          src={url}
          className="w-full"
          onEnded={() => setStatus("played")}
        />
      ) : (
        <button
          type="button"
          onClick={() => void play()}
          disabled={status === "playing" || status === "played"}
          className="inline-flex h-10 items-center rounded-lg bg-[#2b5ce6] px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          {status === "loading"
            ? "Loading audio…"
            : status === "played"
              ? "Audio played"
              : status === "unavailable"
                ? "Audio unavailable"
                : "Play audio"}
        </button>
      )}
    </div>
  );
}
