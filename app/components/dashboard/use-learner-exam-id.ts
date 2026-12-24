"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/app/components/auth-provider";
import type { DashboardExam } from "@/app/components/dashboard/use-dashboard-exam";
import { toDashboardExamId } from "@/lib/exam-ids";

/** Learner Firestore exam id, including older IELTS General Training records. */
export function useLearnerExamId(exam: DashboardExam): string {
  const { user } = useAuth();
  const fallback = toDashboardExamId(exam);
  const [examId, setExamId] = useState(fallback);

  useEffect(() => {
    let cancelled = false;
    setExamId(fallback);
    if (!user?.uid) return;
    void import("@/lib/learner-exam")
      .then(({ resolveLearnerExamId }) => resolveLearnerExamId(exam, user.uid))
      .then((id) => {
        if (!cancelled) setExamId(id);
      })
      .catch(() => {
        if (!cancelled) setExamId(fallback);
      });
    return () => {
      cancelled = true;
    };
  }, [exam, fallback, user?.uid]);

  return examId;
}
