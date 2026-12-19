import type { Metadata } from "next";
import { MockLiveRunner } from "@/app/components/dashboard/mock-live-runner";

export const metadata: Metadata = {
  title: "Mock test | Linguatude",
  robots: { index: false, follow: false },
};

export default function MockSpeakingPage() {
  return <MockLiveRunner />;
}
