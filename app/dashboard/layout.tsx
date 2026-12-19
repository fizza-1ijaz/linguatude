import { RequireOnboarding } from "@/app/components/dashboard/require-onboarding";
import { RequireAuth } from "@/app/components/require-auth";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth>
      <RequireOnboarding>{children}</RequireOnboarding>
    </RequireAuth>
  );
}
