"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useAuth } from "@/app/components/auth-provider";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import { useDashboardExam } from "@/app/components/dashboard/use-dashboard-exam";
import { useExamEntitlement } from "@/app/components/dashboard/use-exam-entitlement";
import { getUserDisplayName } from "@/lib/auth";
import {
  entitlementLabel,
  hasPremiumAccess,
  remainingAi,
  remainingMocks,
} from "@/lib/entitlements";
import { syncStripeCheckout } from "@/lib/functions-billing";

function PremiumWelcomeInner() {
  const params = useSearchParams();
  const sessionId = params.get("session_id");
  const { user } = useAuth();
  const exam = useDashboardExam();
  const { ent, ready } = useExamEntitlement(exam);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(Boolean(sessionId));
  const firstName = getUserDisplayName(user).split(/\s+/)[0] || "there";
  const premium = hasPremiumAccess(ent);
  const trial = ent?.state === "trial" || ent?.state === "trial_cancelled";

  useEffect(() => {
    if (!sessionId) {
      setSyncing(false);
      return;
    }
    let cancelled = false;
    setSyncing(true);
    void syncStripeCheckout(sessionId)
      .catch((err: unknown) => {
        if (!cancelled) {
          setSyncError(
            err instanceof Error ? err.message : "Could not confirm your plan yet.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setSyncing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const aiLeft = remainingAi(ent);
  const mocksLeft = remainingMocks(ent);
  const benefits = trial
    ? [
        {
          title: `${ent?.aiAllowance ?? 25} AI Speaking + Writing attempts`,
          description: "Use your trial allowance for speaking and writing practice.",
        },
        {
          title: `${ent?.mockAllowance ?? 1} full mock test`,
          description: "Your trial includes one full mock for this exam.",
        },
        {
          title: "Complete adaptive learning plan",
          description:
            "A personalized plan that adapts to you and helps you improve faster.",
        },
      ]
    : [
        {
          title: `${ent?.aiAllowance ?? 100} AI Speaking + Writing attempts / month`,
          description: "Paid allowances refresh each entitlement month.",
        },
        {
          title: `${ent?.mockAllowance ?? 3} full mock tests / month`,
          description: "Full mocks are included with Monthly and 3 Months.",
        },
        {
          title: "Complete adaptive learning plan",
          description:
            "A personalized plan that adapts to you and helps you improve faster.",
        },
      ];

  const statusLabel = premium
    ? entitlementLabel(ent)
    : syncing || !ready
      ? "Confirming your plan…"
      : "Waiting for your plan to update";

  return (
    <DashboardShell
      title="Welcome to Premium"
      contentBgClassName="bg-white"
      mainClassName="flex px-4 sm:px-6 lg:px-[1cm] flex-1 flex-col py-8"
    >
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center pb-10 text-center">
        <div className="relative flex size-20 items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-[#E8F5E9]" aria-hidden />
          <span className="relative flex size-14 items-center justify-center rounded-full bg-[#34C759] text-white shadow-md">
            <CheckBig />
          </span>
        </div>

        <p className="mt-6 text-balance text-base font-semibold text-[#141B2B] sm:text-lg">
          Welcome, {firstName}!
        </p>

        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#F0FFF4] px-3 py-1.5 text-sm font-semibold text-[#34C759]">
          <CrownTiny />
          {statusLabel}
        </span>

        <p className="mt-3 text-sm text-[#64748B] sm:text-base">
          {premium
            ? trial
              ? "Your Premium trial is active. Start learning with your trial benefits."
              : "Your Premium plan is active. Start learning with your plan benefits."
            : "Payment is complete. Your dashboard will show the new plan as soon as it is confirmed."}
        </p>

        {premium && aiLeft != null ? (
          <p className="mt-2 text-sm text-[#64748B]">
            {aiLeft} AI attempts left · {mocksLeft ?? 0} full mocks left
          </p>
        ) : null}

        {syncError && !premium ? (
          <p className="mt-3 text-sm text-[#B91C1C]" role="alert">
            {syncError}
          </p>
        ) : null}

        <div className="mt-8 w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white text-left shadow-[0_8px_24px_-16px_rgba(15,23,42,0.16)]">
          {benefits.map((b, i) => (
            <div
              key={b.title}
              className={`flex items-start gap-3 px-5 py-4 ${
                i > 0 ? "border-t border-[#E2E8F0]" : ""
              }`}
            >
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#34C759] text-white">
                <CheckMini />
              </span>
              <div>
                <p className="text-sm font-bold text-[#141B2B] sm:text-base">{b.title}</p>
                <p className="mt-0.5 text-sm leading-5 text-[#64748B]">{b.description}</p>
              </div>
            </div>
          ))}
        </div>

        <Link
          href="/dashboard"
          className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2b5ce6] text-base font-bold text-white transition hover:bg-[#244FE6]"
        >
          <SparkleIcon />
          Start Learning
        </Link>
      </div>
    </DashboardShell>
  );
}

export function PremiumWelcome() {
  return (
    <Suspense fallback={null}>
      <PremiumWelcomeInner />
    </Suspense>
  );
}

function CheckBig() {
  return (
    <svg viewBox="0 0 24 24" className="size-8" fill="none" aria-hidden>
      <path d="M6 12.5 10.5 17 18 8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckMini() {
  return (
    <svg viewBox="0 0 10 10" className="size-2.5" fill="none" aria-hidden>
      <path d="M2 5.2 4 7l4-4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CrownTiny() {
  return (
    <svg viewBox="0 0 14 14" className="size-3.5" fill="none" aria-hidden>
      <path d="M2.5 10 3.5 4.5 5.8 6.5 7 3.5 8.2 6.5 10.5 4.5 11.5 10H2.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 text-[#FBBF24]" fill="currentColor" aria-hidden>
      <path d="M8 1.5 9.2 5.5 13.5 6.5 9.2 7.5 8 11.5 6.8 7.5 2.5 6.5l4.3-1L8 1.5Z" />
    </svg>
  );
}
