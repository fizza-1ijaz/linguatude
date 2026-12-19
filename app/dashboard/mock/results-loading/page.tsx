import type { Metadata } from "next";
import { MockResultsLoadingLive } from "@/app/components/dashboard/mock-results-live";

export const metadata: Metadata = {
  title: "Scoring mock | Linguatude",
  robots: { index: false, follow: false },
};

export default function MockResultsLoadingPage() {
  return <MockResultsLoadingLive />;
}
