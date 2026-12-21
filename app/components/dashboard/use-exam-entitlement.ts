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
    const unsub = watchEntitlement(
      examId,
      (next) => {
        setEnt(next);
        setReady(true);
      },
      user.uid,
    );
    if (!unsub) {
      setEnt(null);
      setReady(true);
    }
    return () => unsub?.();
  }, [examId, loading, user?.uid]);

  return { ent, ready, examId };
}
