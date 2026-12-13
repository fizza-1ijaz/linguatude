"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";
import {
  AccountHeaderRight,
  BackToAccount,
} from "@/app/components/dashboard/account-shared";
import {
  DeviceLimitError,
  getOrCreateLocalDeviceId,
  listDevices,
  registerThisDevice,
  removeDevice,
  type RegisteredDevice,
} from "@/lib/devices";

function formatActive(d: Date | null) {
  if (!d) return "Unknown";
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return `Today, ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
  }
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function AccountDevices() {
  const router = useRouter();
  const [devices, setDevices] = useState<RegisteredDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const currentId = getOrCreateLocalDeviceId();
  const max = 3;

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      try {
        await registerThisDevice();
      } catch (err) {
        if (err instanceof DeviceLimitError) {
          setDevices(err.devices);
          setError("You already have 3 devices. Remove one to use this browser.");
          setLoading(false);
          return;
        }
      }
      setDevices(await listDevices());
    } catch (err) {
      console.warn(err);
      setError("Could not load devices. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function onRemove(id: string) {
    if (busyId) return;
    setBusyId(id);
    setError(null);
    try {
      await removeDevice(id);
      if (id === currentId) {
        router.replace("/login");
        return;
      }
      await refresh();
    } catch (err) {
      console.warn(err);
      setError("Could not remove that device. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <DashboardShell
      title="Device Management"
      contentBgClassName="bg-white"
      mainClassName="flex px-4 sm:px-6 lg:px-[1cm] flex-1 flex-col py-5"
      headerLeft={<BackToAccount />}
      headerRight={<AccountHeaderRight />}
    >
      <div className="flex w-full flex-col gap-5 pb-6">
        <div>
          <span className="inline-flex rounded-full bg-[#DBEAFE] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
            Settings
          </span>
          <p className="mt-3 text-sm leading-relaxed text-[#64748B] sm:text-base">
            Manage the devices where you&apos;re logged in. You can keep up to 3
            devices active at a time.
          </p>
          <p className="mt-3 text-sm font-medium text-[#64748B]">
            {loading ? "…" : devices.length} / {max} devices registered
          </p>
        </div>

        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        {loading ? (
          <p className="text-sm text-[#64748B]">Loading devices…</p>
        ) : devices.length === 0 ? (
          <p className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-6 text-sm text-[#64748B]">
            No devices registered yet.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {devices.map((device) => {
              const isCurrent = device.id === currentId;
              const isWeb = device.platform === "web";
              return (
                <li
                  key={device.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#DBEAFE] text-[#2b5ce6]">
                      {isWeb ? <LaptopIcon /> : <PhoneIcon />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-bold text-[#141B2B]">
                        {device.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[#64748B]">
                        {isCurrent ? (
                          <span
                            className="size-1.5 shrink-0 rounded-full bg-[#22C55E]"
                            aria-hidden
                          />
                        ) : null}
                        Last active: {formatActive(device.lastActive)}
                      </p>
                      <div className="mt-3">
                        {isCurrent ? (
                          <span className="inline-flex rounded-full bg-[#DBEAFE] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8]">
                            Current Device
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === device.id}
                            onClick={() => void onRemove(device.id)}
                            className="inline-flex rounded-full border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-semibold text-[#DC2626] transition hover:bg-[#FEF2F2] disabled:opacity-60"
                          >
                            {busyId === device.id ? "Removing…" : "Remove"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex items-start gap-3 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3.5">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#DBEAFE] text-[#2b5ce6]">
            <ShieldSecure />
          </span>
          <div className="min-w-0 text-sm">
            <p className="font-bold text-[#141B2B]">Keep your account secure</p>
            <p className="mt-0.5 leading-relaxed text-[#64748B]">
              If you notice any unfamiliar device, remove it immediately.
            </p>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 22 22" className="size-5" fill="none" aria-hidden>
      <rect x="6" y="2.5" width="10" height="17" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9.5 16.5h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function LaptopIcon() {
  return (
    <svg viewBox="0 0 22 22" className="size-5" fill="none" aria-hidden>
      <rect x="3.5" y="4.5" width="15" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M2 16.5h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function ShieldSecure() {
  return (
    <svg viewBox="0 0 18 18" className="size-4" fill="none" aria-hidden>
      <path
        d="M9 2.5 3.5 5v4c0 3.3 2.3 6.3 5.5 7.2 3.2-.9 5.5-3.9 5.5-7.2V5L9 2.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="m6.8 9 1.6 1.6 2.8-2.9"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
