"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/app/components/auth-provider";
import {
  markNotificationRead,
  watchNotifications,
  type InboxNotification,
} from "@/lib/notifications";

export function NotificationBellButton() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<InboxNotification[]>([]);

  useEffect(() => {
    if (!user?.uid) {
      setItems([]);
      return;
    }
    const unsub = watchNotifications(setItems, user.uid);
    return () => {
      unsub?.();
    };
  }, [user?.uid]);

  const unread = items.filter((n) => !n.read).length;

  async function openItem(n: InboxNotification) {
    if (!n.read) {
      try {
        await markNotificationRead(n.id);
      } catch {
        /* ignore */
      }
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex size-10 items-center justify-center rounded-full bg-white text-[#64748B] shadow-sm ring-1 ring-[#E2E8F0]"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <BellIcon />
        {unread > 0 ? (
          <span className="absolute right-2 top-2 size-2 rounded-full bg-[#EF4444] ring-2 ring-white" />
        ) : null}
      </button>

      {open ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 cursor-default"
            aria-label="Close notifications"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
            <div className="border-b border-[#E2E8F0] px-4 py-3">
              <p className="text-sm font-bold text-[#141B2B]">Notifications</p>
            </div>
            <ul className="max-h-80 overflow-y-auto">
              {items.length === 0 ? (
                <li className="px-4 py-6 text-sm text-[#64748B]">
                  You&apos;re all caught up.
                </li>
              ) : (
                items.slice(0, 20).map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => void openItem(n)}
                      className={`flex w-full flex-col gap-0.5 px-4 py-3 text-left transition hover:bg-[#F8FAFC] ${
                        n.read ? "" : "bg-[#EEF2FF]/60"
                      }`}
                    >
                      <span className="text-sm font-semibold text-[#141B2B]">
                        {n.title}
                      </span>
                      {n.body ? (
                        <span className="line-clamp-2 text-xs text-[#64748B]">
                          {n.body}
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </>
      ) : null}
    </div>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="none" aria-hidden>
      <path
        d="M10 2.5a4.5 4.5 0 0 0-4.5 4.5v2.2c0 .6-.2 1.2-.6 1.7L3.8 12.5c-.5.6-.1 1.5.7 1.5h11c.8 0 1.2-.9.7-1.5l-1.1-1.6c-.4-.5-.6-1.1-.6-1.7V7A4.5 4.5 0 0 0 10 2.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M8.2 14.5a1.8 1.8 0 0 0 3.6 0"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
