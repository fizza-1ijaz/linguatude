"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/app/components/auth-provider";
import { readOnboardingStatus } from "@/lib/onboarding-answers";

/** Onboarding is only for a new account. A finished learner goes to the dashboard. */
export function SkipFinishedOnboarding({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (loading || !user) return;
    let cancelled = false;
    void (async () => {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const status = await readOnboardingStatus(user.uid);
        if (cancelled) return;
        if (status === "complete" || (status === "unknown" && attempt === 2)) {
          router.replace("/dashboard");
          return;
        }
        if (status === "incomplete") {
          setAllowed(true);
          return;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 800 * (attempt + 1)));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loading, user, router]);

  if (!allowed) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F8FAFC] text-sm font-medium text-[#64748B]">
        Checking your setup…
      </div>
    );
  }
  return <>{children}</>;
}
