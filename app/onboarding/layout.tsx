import { RequireAuth } from "@/app/components/require-auth";
import { DiagnosticSessionProvider } from "@/app/components/diagnostic/diagnostic-session-context";
import { SkipFinishedOnboarding } from "@/app/components/onboarding/skip-finished-onboarding";

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth>
      <SkipFinishedOnboarding>
        <DiagnosticSessionProvider>{children}</DiagnosticSessionProvider>
      </SkipFinishedOnboarding>
    </RequireAuth>
  );
}
