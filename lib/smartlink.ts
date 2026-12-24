export const APP_STORE_URL = "https://apps.apple.com/app/id6839592785";
export const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.skyensystems.linguatude";
export const WEB_URL = "https://linguatude.com";

export type SmartlinkTarget = "ios" | "android" | "web";

/** Clear phone and tablet user agents. iPadOS desktop mode looks like a Mac, so that case is decided in the browser. */
export function smartlinkTargetFromUserAgent(userAgent: string): SmartlinkTarget | null {
  const ua = userAgent || "";
  if (/android/i.test(ua)) return "android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  return null;
}

export function smartlinkUrl(target: SmartlinkTarget): string {
  if (target === "ios") return APP_STORE_URL;
  if (target === "android") return PLAY_STORE_URL;
  return WEB_URL;
}
