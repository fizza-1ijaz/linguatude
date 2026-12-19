"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  OnboardingContinueButton,
  OnboardingShell,
} from "@/app/components/onboarding/onboarding-shell";
import {
  ONBOARDING_ROUTES,
  readOnboardingState,
  writeOnboardingState,
} from "@/app/components/onboarding/onboarding-state";

const OPTIONS = [
  { id: "study", label: "Higher study abroad" },
  { id: "migration", label: "Migration / permanent residency" },
  { id: "work", label: "Work / job" },
  { id: "professional", label: "Professional registration (e.g. nursing, medicine)" },
  { id: "family", label: "Family / spouse visa" },
  { id: "other", label: "Other" },
] as const;

export function OnboardingPurposeStep() {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const [other, setOther] = useState("");
  const exam = readOnboardingState().exam;
  const examName = exam === "pte" ? "PTE" : "IELTS";
  const canContinue =
    selected != null && (selected !== "other" || other.trim().length > 0);

  function continueNext() {
    if (!canContinue || !selected) return;
    writeOnboardingState({ purposeDone: true });
    try {
      window.localStorage.setItem(
        "linguatude_onboarding_purpose",
        JSON.stringify({ reason: selected, other: selected === "other" ? other.trim() : null }),
      );
    } catch {
      /* ignore */
    }
    void import("@/lib/onboarding-answers").then(({ savePurpose }) => {
      savePurpose(exam, selected, other);
    });
    router.push(ONBOARDING_ROUTES.routine);
  }

  return (
    <OnboardingShell step={2} scrollable>
      <div className="flex w-full flex-col gap-4 pb-2">
        <header className="text-center">
          <h1 className="text-xl font-bold text-[#0F172A]">
            Why are you taking {examName}?
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">Choose one. This is required.</p>
        </header>
        <div className="space-y-2">
          {OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelected(opt.id)}
              className={`w-full rounded-xl border px-4 py-3 text-left text-sm font-semibold ${
                selected === opt.id
                  ? "border-[#2b5ce6] bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-[#E2E8F0] bg-white text-[#141B2B]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {selected === "other" ? (
          <input
            value={other}
            onChange={(e) => setOther(e.target.value)}
            placeholder="Tell us briefly"
            className="h-11 rounded-xl border border-[#E2E8F0] px-3 text-sm"
          />
        ) : null}
        <OnboardingContinueButton disabled={!canContinue} onClick={continueNext}>
          Continue
        </OnboardingContinueButton>
      </div>
    </OnboardingShell>
  );
}
