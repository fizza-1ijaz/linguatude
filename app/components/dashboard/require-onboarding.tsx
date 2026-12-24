"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/app/components/auth-provider";
import { readOnboardingStatus } from "@/lib/onboarding-answers";
import { getUserProfile } from "@/lib/user-profile";

export function RequireOnboarding({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (loading || !user) return;
    if (pathname.startsWith("/dashboard/account/devices")) {
      setReady(true);
      return;
    }
    let cancelled = false;
    void (async () => {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const status = await readOnboardingStatus(user.uid);
        if (cancelled) return;
        if (status === "complete") {
          setReady(true);
          return;
        }
        if (status === "incomplete") {
          try {
            const profile = await getUserProfile(user.uid);
            if (profile?.onboardingComplete === true) {
              if (!cancelled) setReady(true);
              return;
            }
          } catch {
            /* profile flag is optional */
          }
          if (!cancelled) router.replace("/onboarding");
          return;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 800 * (attempt + 1)));
      }
      // The account could not be read. Keep a returning learner on the dashboard
      // instead of sending them through onboarding again.
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [loading, user, router, pathname]);

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F8FAFC] text-sm font-medium text-[#64748B]">
        Checking your setup…
      </div>
    );
  }
  return <>{children}</>;
}
