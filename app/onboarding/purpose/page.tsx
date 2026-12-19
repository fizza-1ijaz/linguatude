import type { Metadata } from "next";
import { OnboardingPurposeStep } from "@/app/components/onboarding/onboarding-purpose-step";

export const metadata: Metadata = {
  title: "Why this exam | Linguatude",
  description: "Tell us why you are preparing for this exam.",
  robots: { index: false, follow: false },
};

export default function OnboardingPurposePage() {
  return <OnboardingPurposeStep />;
}
