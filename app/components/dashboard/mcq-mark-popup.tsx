"use client";

import type { McqMark } from "@/lib/live-answer";

export function McqMarkPopup({
  mark,
  nextLabel,
  onNext,
}: {
  mark: McqMark;
  nextLabel: string;
  onNext: () => void;
}) {
  const passed = mark.correct;
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#E2E8F0] bg-white px-4 py-3 shadow-[0_-8px_24px_-16px_rgba(15,23,42,0.35)] sm:px-6">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
        <div>
          <p
            className={`text-sm font-bold ${
              passed ? "text-[#15803D]" : "text-[#B91C1C]"
            }`}
          >
            {passed ? "Correct" : "Wrong"}
          </p>
          <p className="text-2xl font-bold tabular-nums text-[#0F172A]">
            {mark.score}/{mark.maxScore}
          </p>
        </div>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex h-11 items-center rounded-xl bg-[#2b5ce6] px-5 text-sm font-semibold text-white"
        >
          {nextLabel}
        </button>
      </div>
    </div>
  );
}
