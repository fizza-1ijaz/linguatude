"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_PRICE_CURRENCY,
  PRICE_CURRENCIES,
  PRICE_CURRENCY_KEY,
  isPriceCurrency,
  type PriceCurrency,
} from "@/lib/pricing";

export function usePriceCurrency(): [PriceCurrency, (next: PriceCurrency) => void] {
  const [currency, setCurrency] = useState<PriceCurrency>(DEFAULT_PRICE_CURRENCY);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PRICE_CURRENCY_KEY);
      if (isPriceCurrency(saved)) setCurrency(saved);
    } catch {
      /* ignore */
    }
  }, []);

  function update(next: PriceCurrency) {
    setCurrency(next);
    try {
      window.localStorage.setItem(PRICE_CURRENCY_KEY, next);
    } catch {
      /* ignore */
    }
  }

  return [currency, update];
}

export function CurrencySelect({
  value,
  onChange,
}: {
  value: PriceCurrency;
  onChange: (next: PriceCurrency) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#464557]">
      <span>Currency</span>
      <select
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          if (isPriceCurrency(next)) onChange(next);
        }}
        className="h-9 rounded-lg border border-[#c7c4db] bg-white px-2.5 text-sm font-bold text-[#191c1f] outline-none focus:border-[#2D5BFF] focus:ring-2 focus:ring-[#2D5BFF]/30"
        aria-label="Currency"
      >
        {PRICE_CURRENCIES.map((code) => (
          <option key={code} value={code}>
            {code}
          </option>
        ))}
      </select>
    </label>
  );
}
