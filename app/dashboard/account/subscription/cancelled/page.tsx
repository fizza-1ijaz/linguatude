import { redirect } from "next/navigation";

export default function SubscriptionCancelledPage() {
  redirect("/dashboard/account/subscription");
}
