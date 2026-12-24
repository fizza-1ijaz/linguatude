import { auth } from "@/lib/firebase";

const agreed = new Set<string>();
let asking: Promise<boolean> | null = null;
let openDialog: ((open: boolean) => void) | null = null;
let settle: ((ok: boolean) => void) | null = null;

export function registerAiConsentDialog(open: (show: boolean) => void) {
  openDialog = open;
  return () => {
    if (openDialog === open) openDialog = null;
  };
}

export function resolveAiConsent(ok: boolean) {
  const uid = auth.currentUser?.uid;
  if (ok && uid) {
    agreed.add(uid);
    try {
      window.localStorage.setItem(
        `ai_consent_${uid}`,
        new Date().toISOString(),
      );
    } catch {
      /* ignore */
    }
  }
  openDialog?.(false);
  settle?.(ok);
  settle = null;
}

/**
 * Permission to send answers to the AI services that check them.
 * Asked once per account in this browser, before the first spoken or
 * written answer or Ayra message. Signed-out visitors are not asked.
 */
export async function ensureAiConsent(): Promise<boolean> {
  const uid = auth.currentUser?.uid;
  if (!uid || agreed.has(uid)) return true;
  try {
    if (window.localStorage.getItem(`ai_consent_${uid}`)) {
      agreed.add(uid);
      return true;
    }
  } catch {
    /* ask again if storage is blocked */
  }
  if (asking) return asking;
  asking = new Promise<boolean>((resolve) => {
    settle = resolve;
    if (!openDialog) {
      resolve(false);
      settle = null;
      return;
    }
    openDialog(true);
  }).finally(() => {
    asking = null;
  });
  return asking;
}

export class AiConsentError extends Error {
  constructor() {
    super("Permission is needed before this answer can be sent for checking.");
    this.name = "AiConsentError";
  }
}

export async function requireAiConsent(): Promise<void> {
  if (!(await ensureAiConsent())) throw new AiConsentError();
}
