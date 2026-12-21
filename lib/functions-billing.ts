import { httpsCallable } from "firebase/functions";
import { functions } from "@/lib/firebase";
import { functionsErrorMessage } from "@/lib/functions-learning";

export type StripePlan = "monthly" | "quarterly";

function siteOrigin() {
  if (typeof window !== "undefined") return window.location.origin;
  return process.env.NEXT_PUBLIC_SITE_URL || "https://linguatude.com";
}

export async function startStripeCheckout(input: {
  plan: StripePlan;
  trial?: boolean;
  successPath?: string;
  cancelPath?: string;
}): Promise<void> {
  const origin = siteOrigin();
  const callable = httpsCallable<
    {
      plan: StripePlan;
      trial?: boolean;
      successUrl: string;
      cancelUrl: string;
    },
    { url?: string }
  >(functions, "createStripeCheckout");

  try {
    const result = await callable({
      plan: input.plan,
      trial: input.trial === true,
      successUrl: `${origin}${input.successPath ?? "/dashboard/premium/welcome?checkout=success"}`,
      cancelUrl: `${origin}${input.cancelPath ?? "/pricing?checkout=cancelled"}`,
    });
    const url = result.data?.url;
    if (!url) throw new Error("Stripe did not return a checkout URL.");
    window.location.assign(url);
  } catch (err) {
    throw new Error(functionsErrorMessage(err));
  }
}

export async function syncStripeCheckout(sessionId: string): Promise<void> {
  const callable = httpsCallable<{ sessionId: string }, { applied?: boolean }>(
    functions,
    "syncStripeCheckout",
  );
  try {
    await callable({ sessionId });
  } catch (err) {
    throw new Error(functionsErrorMessage(err));
  }
}

export async function openStripePortal(
  returnPath = "/dashboard/account/subscription",
): Promise<void> {
  const origin = siteOrigin();
  const callable = httpsCallable<{ returnUrl: string }, { url?: string }>(
    functions,
    "createStripePortal",
  );
  try {
    const result = await callable({ returnUrl: `${origin}${returnPath}` });
    const url = result.data?.url;
    if (!url) throw new Error("Stripe did not return a billing portal URL.");
    window.location.assign(url);
  } catch (err) {
    throw new Error(functionsErrorMessage(err));
  }
}
