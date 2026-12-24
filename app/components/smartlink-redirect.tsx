"use client";

import { useEffect, useState } from "react";
import {
  APP_STORE_URL,
  PLAY_STORE_URL,
  WEB_URL,
  type SmartlinkTarget,
} from "@/lib/smartlink";

function detectTarget(): SmartlinkTarget {
  const ua = navigator.userAgent || "";
  const touch = navigator.maxTouchPoints > 1;
  const finger =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;

  if (/android/i.test(ua) || (/X11; Linux/.test(ua) && touch && finger)) {
    return "android";
  }
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch)) {
    return "ios";
  }
  return "web";
}

const DESTINATIONS: Record<SmartlinkTarget, string> = {
  ios: APP_STORE_URL,
  android: PLAY_STORE_URL,
  web: WEB_URL,
};

const LABELS: Record<SmartlinkTarget, string> = {
  ios: "the App Store",
  android: "Google Play",
  web: "linguatude.com",
};

export function SmartlinkRedirect() {
  const [stuck, setStuck] = useState(false);
  const [label, setLabel] = useState("Opening…");

  useEffect(() => {
    const target = detectTarget();
    setLabel(`Opening ${LABELS[target]}…`);
    const go = window.setTimeout(() => {
      window.location.replace(DESTINATIONS[target]);
    }, 400);
    const fallback = window.setTimeout(() => setStuck(true), 5000);
    return () => {
      window.clearTimeout(go);
      window.clearTimeout(fallback);
    };
  }, []);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[linear-gradient(160deg,#0b3fa6_0%,#0a5bd0_60%,#0a74b0_100%)] px-6 text-center text-white">
      <div className="w-full max-w-xs">
        <img
          src="/linguatude.webp"
          alt=""
          width={96}
          height={96}
          className="mx-auto size-24 rounded-[1.35rem] bg-white object-cover shadow-[0_10px_28px_rgba(1,22,47,0.35)]"
        />
        <h1 className="mt-4 text-[1.625rem] font-semibold leading-tight">Linguatude</h1>
        <p className="mt-1 text-base" role="status">
          {stuck ? "Didn't open? Choose where to go:" : label}
        </p>
        {stuck ? null : (
          <div
            className="mt-5 h-2 overflow-hidden rounded-full bg-white/30"
            role="progressbar"
            aria-label="Loading"
          >
            <span className="block h-full w-4/5 rounded-full bg-white" />
          </div>
        )}
        <nav className={`mt-5 flex flex-col gap-2.5 ${stuck ? "" : "sr-only"}`}>
          <a
            href={APP_STORE_URL}
            className="rounded-xl border border-white/60 px-4 py-3 font-semibold text-white"
          >
            App Store
          </a>
          <a
            href={PLAY_STORE_URL}
            className="rounded-xl border border-white/60 px-4 py-3 font-semibold text-white"
          >
            Google Play
          </a>
          <a
            href={WEB_URL}
            className="rounded-xl border border-white bg-white px-4 py-3 font-semibold text-[#0b3fa6]"
          >
            linguatude.com
          </a>
        </nav>
      </div>
    </main>
  );
}
