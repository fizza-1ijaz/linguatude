import { redirect } from "next/navigation";

export default function MockRecommendedPage() {
  redirect("/dashboard/mock/results");
}
