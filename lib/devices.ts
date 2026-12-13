import { collection, getDocs } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import {
  callRegisterDevice,
  callRemoveDevice,
  functionsErrorCode,
  functionsErrorDetails,
} from "@/lib/functions-learning";

export type RegisteredDevice = {
  id: string;
  name: string;
  platform: string;
  lastActive: Date | null;
};

const DEVICE_ID_KEY = "linguatude.deviceId";

export function getOrCreateLocalDeviceId(): string {
  if (typeof window === "undefined") return "web_server";
  try {
    let id = window.localStorage.getItem(DEVICE_ID_KEY);
    if (!id || id.length < 8) {
      const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
      id = Array.from({ length: 24 }, () =>
        alphabet[Math.floor(Math.random() * alphabet.length)],
      ).join("");
      window.localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return `web_${Date.now().toString(36)}`;
  }
}

export function webDeviceName(): string {
  if (typeof navigator === "undefined") return "Web browser";
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return "Edge browser";
  if (/Chrome\//.test(ua)) return "Chrome browser";
  if (/Firefox\//.test(ua)) return "Firefox browser";
  if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) return "Safari browser";
  return "Web browser";
}

export class DeviceLimitError extends Error {
  devices: RegisteredDevice[];
  constructor(devices: RegisteredDevice[]) {
    super("Device limit reached (3).");
    this.name = "DeviceLimitError";
    this.devices = devices;
  }
}

function parseDevicesFromDetails(details: unknown): RegisteredDevice[] {
  if (typeof details !== "object" || details === null) return [];
  const raw = (details as { devices?: unknown }).devices;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((d): d is Record<string, unknown> => typeof d === "object" && d !== null)
    .map((d) => ({
      id: String(d.id ?? ""),
      name: String(d.name ?? "Unknown device"),
      platform: String(d.platform ?? "other"),
      lastActive:
        typeof d.lastActiveMs === "number"
          ? new Date(d.lastActiveMs)
          : null,
    }))
    .filter((d) => d.id);
}

/** Register this browser. Returns conflict devices when limit hit. */
export async function registerThisDevice(): Promise<RegisteredDevice[] | null> {
  try {
    await callRegisterDevice({
      deviceId: getOrCreateLocalDeviceId(),
      name: webDeviceName(),
      platform: "web",
    });
    return null;
  } catch (err) {
    if (functionsErrorCode(err).includes("resource-exhausted")) {
      const listed = parseDevicesFromDetails(functionsErrorDetails(err));
      if (listed.length) throw new DeviceLimitError(listed);
    }
    console.warn("registerThisDevice:", err);
    return null;
  }
}

export async function listDevices(
  uid = auth.currentUser?.uid,
): Promise<RegisteredDevice[]> {
  if (!uid) return [];
  const snap = await getDocs(collection(db, "users", uid, "devices"));
  const out: RegisteredDevice[] = snap.docs.map((d) => {
    const data = d.data();
    const when = data.lastActive;
    let lastActive: Date | null = null;
    if (when && typeof when.toDate === "function") lastActive = when.toDate();
    return {
      id: d.id,
      name: typeof data.name === "string" ? data.name : "Unknown device",
      platform: typeof data.platform === "string" ? data.platform : "other",
      lastActive,
    };
  });
  out.sort(
    (a, b) =>
      (b.lastActive?.getTime() ?? 0) - (a.lastActive?.getTime() ?? 0),
  );
  return out;
}

export async function removeDevice(deviceId: string): Promise<void> {
  await callRemoveDevice(deviceId);
}
