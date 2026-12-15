import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getFunctions, type Functions } from "firebase/functions";
import { getStorage, type FirebaseStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
  ...(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID
    ? { measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID }
    : {}),
};

/** Region of deployed auth callables (sendPasswordReset, sendVerificationEmail, verifyEmailCode). */
export const FIREBASE_FUNCTIONS_REGION = "us-central1";

/** False when NEXT_PUBLIC_FIREBASE_* are missing (e.g. Vercel build without env). */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
);

/**
 * Real Firebase instances (not Proxies). Firestore `doc()` / `collection()` use
 * instanceof checks that fail on Proxy wrappers.
 *
 * When env is missing at build time, leave undefined so importing this module
 * does not throw auth/invalid-api-key during prerender.
 */
const app: FirebaseApp | undefined = isFirebaseConfigured
  ? getApps().length
    ? getApp()
    : initializeApp(firebaseConfig)
  : undefined;

export const auth: Auth = (app ? getAuth(app) : undefined) as Auth;
export const db: Firestore = (app ? getFirestore(app) : undefined) as Firestore;
export const storage: FirebaseStorage = (
  app ? getStorage(app) : undefined
) as FirebaseStorage;
export const functions: Functions = (
  app ? getFunctions(app, FIREBASE_FUNCTIONS_REGION) : undefined
) as Functions;

/** Analytics is browser-only; safe no-op during SSR/prerender. */
export async function initFirebaseAnalytics(): Promise<void> {
  if (typeof window === "undefined") return;
  if (!process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID) return;
  if (!app) return;
  const { getAnalytics, isSupported } = await import("firebase/analytics");
  if (await isSupported()) {
    getAnalytics(app);
  }
}

export default app as FirebaseApp;
