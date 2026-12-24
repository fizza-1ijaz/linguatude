import type { Metadata } from "next";
import { PrivacyPolicyPageShell } from "@/app/components/privacy-page-content";

export const metadata: Metadata = {
  title: "Privacy Policy | Linguatude",
  description:
    "Linguatude Privacy Policy. How we collect, use and share account, practice and AI scoring information. Last updated 20 December 2026.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return <PrivacyPolicyPageShell />;
}
