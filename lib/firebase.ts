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
};

/** Region of deployed auth callables (sendPasswordReset, sendVerificationEmail, verifyEmailCode). */
export const FIREBASE_FUNCTIONS_REGION = "us-central1";

/** False when NEXT_PUBLIC_FIREBASE_* are missing (e.g. Vercel build without env). */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
);

function getFirebaseApp(): FirebaseApp {
  if (getApps().length) return getApp();
  if (!isFirebaseConfigured) {
    throw new Error(
      "Firebase is not configured. Set NEXT_PUBLIC_FIREBASE_API_KEY (and related) in the environment.",
    );
  }
  return initializeApp(firebaseConfig);
}

/**
 * Lazy proxies so importing this module during Next.js prerender/build does
 * not call getAuth() with an empty apiKey (auth/invalid-api-key).
 */
function lazyService<T extends object>(factory: () => T): T {
  let instance: T | undefined;
  return new Proxy({} as T, {
    get(_target, prop, receiver) {
      if (!instance) instance = factory();
      const value = Reflect.get(instance as object, prop, receiver);
      return typeof value === "function"
        ? (value as (...args: unknown[]) => unknown).bind(instance)
        : value;
    },
  });
}

export const auth: Auth = lazyService(() => getAuth(getFirebaseApp()));
export const db: Firestore = lazyService(() => getFirestore(getFirebaseApp()));
export const storage: FirebaseStorage = lazyService(() =>
  getStorage(getFirebaseApp()),
);
export const functions: Functions = lazyService(() =>
  getFunctions(getFirebaseApp(), FIREBASE_FUNCTIONS_REGION),
);

export default lazyService(() => getFirebaseApp()) as FirebaseApp;
