import type { Metadata } from "next";
import { MockResultsLive } from "@/app/components/dashboard/mock-results-live";

export const metadata: Metadata = {
  title: "Mock results | Linguatude",
  robots: { index: false, follow: false },
};

export default function MockResultsPage() {
  return <MockResultsLive />;
}
