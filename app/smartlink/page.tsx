import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SmartlinkRedirect } from "@/app/components/smartlink-redirect";
import {
  smartlinkTargetFromUserAgent,
  smartlinkUrl,
} from "@/lib/smartlink";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Get Linguatude",
  description:
    "Open Linguatude on the App Store, Google Play, or linguatude.com.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/smartlink" },
};

export default async function SmartlinkPage() {
  const userAgent = (await headers()).get("user-agent") ?? "";
  const target = smartlinkTargetFromUserAgent(userAgent);
  if (target) redirect(smartlinkUrl(target));
  return <SmartlinkRedirect />;
}
