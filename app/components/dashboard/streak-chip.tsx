"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function StreakChip({ examId }: { examId: string }) {
  const [streak, setStreak] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void import("@/lib/aggregates")
      .then(({ getAggregates }) => getAggregates(examId))
      .then((agg) => {
        if (cancelled) return;
        const n = agg?.streak?.current;
        setStreak(typeof n === "number" ? n : 0);
      })
      .catch(() => {
        if (!cancelled) setStreak(null);
      });
    return () => {
      cancelled = true;
    };
  }, [examId]);

  return (
    <Link
      href="/dashboard/streak"
      className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1.5 text-sm font-semibold text-[#EA580C] ring-1 ring-[#FED7AA]/80"
    >
      <FlameIcon className="size-4 text-[#F97316]" />
      {streak == null || streak === 0 ? "–" : `${streak} Day Streak`}
    </Link>
  );
}

function FlameIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path d="M10.2 2.4c.4 2.1-.2 3.5-1.3 4.7-.9 1-1.4 1.8-1.4 3 0 1.4.9 2.5 2.2 2.5 1.4 0 2.4-1.1 2.4-2.6 0-.7-.2-1.3-.5-1.9 1.6 1 2.6 2.5 2.6 4.3 0 3-2.3 5.2-5.2 5.2S4 15.4 4 12.4c0-2.6 1.4-4.4 2.8-5.8C8.2 5.1 9.4 4 10.2 2.4Z" />
    </svg>
  );
}
