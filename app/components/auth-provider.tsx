"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import { signOut as firebaseSignOut } from "@/lib/auth";
import { touchLastActive } from "@/lib/user-profile";
import { AiConsentDialog } from "@/app/components/ai-consent-dialog";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setUser(null);
      setLoading(false);
      console.error(
        "Firebase env missing: set NEXT_PUBLIC_FIREBASE_* in Vercel/project settings.",
      );
      return;
    }
    void import("@/lib/firebase").then(({ initFirebaseAnalytics }) =>
      initFirebaseAnalytics().catch(() => {
        /* analytics optional */
      }),
    );
    const unsub = onAuthStateChanged(auth, (next) => {
      setUser(next);
      setLoading(false);
      if (next) {
        // Do not create users/{uid} — Cloud Function onUserCreate owns that.
        void touchLastActive(next);
        // Register this browser (max 3 devices) — same as mobile on sign-in.
        void import("@/lib/devices")
          .then(({ registerThisDevice, DeviceLimitError }) =>
            registerThisDevice().catch((err) => {
              if (err instanceof DeviceLimitError) {
                window.location.assign("/dashboard/account/devices/limit");
              }
            }),
          )
          .catch(() => {
            /* ignore */
          });
        void import("@/lib/free-credits")
          .then(({ syncWebFreeCredits }) => syncWebFreeCredits())
          .catch(() => {
            /* ignore */
          });
      }
    });
    return unsub;
  }, []);

  const signOut = useCallback(async () => {
    if (!isFirebaseConfigured) return;
    await firebaseSignOut();
  }, []);

  const refreshUser = useCallback(async () => {
    if (!isFirebaseConfigured || !auth.currentUser) {
      setUser(null);
      return;
    }
    await auth.currentUser.reload();
    setUser(auth.currentUser);
    await touchLastActive(auth.currentUser);
  }, []);

  const value = useMemo(
    () => ({ user, loading, signOut, refreshUser }),
    [user, loading, signOut, refreshUser],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AiConsentDialog />
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
