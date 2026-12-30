"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/app/components/auth-provider";
import {
  watchEntitlement,
  type EntitlementDoc,
} from "@/lib/entitlements";
import type { DashboardExam } from "@/app/components/dashboard/use-dashboard-exam";

export function examEntitlementId(exam: DashboardExam): string {
  return exam === "pte" ? "pte" : "ielts_ac";
}

export function useExamEntitlement(exam: DashboardExam): {
  ent: EntitlementDoc | null;
  ready: boolean;
  examId: string;
} {
  const { user, loading } = useAuth();
  const examId = examEntitlementId(exam);
  const [ent, setEnt] = useState<EntitlementDoc | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user?.uid) {
      setEnt(null);
      setReady(true);
      return;
    }
    setReady(false);
    let cancelled = false;
    let ensured = false;
    let snapped = false;
    const markReady = () => {
      if (!cancelled && ensured && snapped) setReady(true);
    };
    void import("@/lib/entitlements").then(({ ensureEntitlement }) =>
      ensureEntitlement(examId).finally(() => {
        ensured = true;
        markReady();
      }),
    );
    const unsub = watchEntitlement(
      examId,
      (next) => {
        setEnt(next);
        snapped = true;
        markReady();
      },
      user.uid,
    );
    if (!unsub) {
      setEnt(null);
      setReady(true);
    }
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, [examId, loading, user?.uid]);

  return { ent, ready, examId };
}
