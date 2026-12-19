import type { Metadata } from "next";
import { MockLiveRunner } from "@/app/components/dashboard/mock-live-runner";

export const metadata: Metadata = {
  title: "Mock test | Linguatude",
  description: "Live mock test driven by the server session.",
  robots: { index: false, follow: false },
};

export default function MockListeningPage() {
  return <MockLiveRunner />;
}
