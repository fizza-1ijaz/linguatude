import type { Metadata } from "next";
import { SpeakSessionLive } from "@/app/components/dashboard/speak-session-live";

export const metadata: Metadata = {
  title: "Speaking practice | Linguatude",
  description: "Record a speaking answer and get a scored result.",
  robots: { index: false, follow: false },
};

export default function SpeakSessionPage() {
  return <SpeakSessionLive />;
}
