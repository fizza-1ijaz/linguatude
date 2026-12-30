import { httpsCallable } from "firebase/functions";
import { functions } from "@/lib/firebase";
import { getOrCreateLocalDeviceId } from "@/lib/devices";

async function callFreeCredits(name: "syncWebFreeCredits" | "recordWebFreeCreditUse") {
  if (typeof window === "undefined") return;
  const deviceId = getOrCreateLocalDeviceId();
  await httpsCallable(functions, name)({ deviceId });
}

/** Keep this browser and this account from receiving free credits twice. */
export async function syncWebFreeCredits(): Promise<void> {
  try {
    await callFreeCredits("syncWebFreeCredits");
  } catch (err) {
    console.warn("syncWebFreeCredits:", err);
  }
}

/** Mark this browser after a free speaking or writing credit is used. */
export async function recordWebFreeCreditUse(): Promise<void> {
  try {
    await callFreeCredits("recordWebFreeCreditUse");
  } catch (err) {
    console.warn("recordWebFreeCreditUse:", err);
  }
}
