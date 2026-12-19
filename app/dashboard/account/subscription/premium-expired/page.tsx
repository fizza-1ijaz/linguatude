import { redirect } from "next/navigation";

export default function PremiumExpiredPage() {
  redirect("/dashboard/account/subscription");
}
