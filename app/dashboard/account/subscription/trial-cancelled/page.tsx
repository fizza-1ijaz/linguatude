import { redirect } from "next/navigation";

export default function TrialCancelledPage() {
  redirect("/dashboard/account/subscription");
}
