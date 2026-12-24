"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  registerAiConsentDialog,
  resolveAiConsent,
} from "@/lib/ai-consent";

export function AiConsentDialog() {
  const [open, setOpen] = useState(false);

  useEffect(() => registerAiConsentDialog(setOpen), []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#0F172A]/45 p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-consent-title"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white px-6 pb-5 pt-6 shadow-xl sm:rounded-2xl"
      >
        <h2
          id="ai-consent-title"
          className="text-lg font-bold text-[#141B2B]"
        >
          AI checks your answers
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#475569]">
          To score your answers and reply to you, Linguatude sends:
        </p>
        <ul className="mt-3 space-y-2.5 text-sm font-semibold leading-6 text-[#334155]">
          <li>
            your writing, your messages to Ayra and the text of your speech to
            OpenAI
          </li>
          <li>your voice recordings to Deepgram</li>
        </ul>
        <p className="mt-3 text-sm leading-6 text-[#475569]">
          They are used only for this service.
        </p>
        <Link
          href="/privacy-policy"
          className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-[#2563EB] underline"
        >
          Privacy Policy
        </Link>
        <button
          type="button"
          onClick={() => resolveAiConsent(true)}
          className="mt-1 inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#2563EB] text-sm font-bold text-white"
        >
          I agree
        </button>
        <button
          type="button"
          onClick={() => resolveAiConsent(false)}
          className="mt-1 inline-flex h-11 w-full items-center justify-center text-sm font-semibold text-[#64748B]"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
