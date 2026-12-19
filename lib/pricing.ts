import pricingPlans from "@/content/pricing-plans.json";

export type PriceCurrency = "USD" | "PKR" | "AUD";
export type PaidPlan = "monthly" | "yearly";

export const PRICE_CURRENCIES = pricingPlans.currencies as PriceCurrency[];
export const DEFAULT_PRICE_CURRENCY: PriceCurrency = "USD";
export const PRICE_CURRENCY_KEY = "linguatude_price_currency";

type PlanPrice = { launch: number; regular: number };

const TABLE = pricingPlans.launchPrices as Record<
  PriceCurrency,
  Record<PaidPlan, PlanPrice>
>;

export function isPriceCurrency(value: string | null): value is PriceCurrency {
  return value === "USD" || value === "PKR" || value === "AUD";
}

export function planPrice(currency: PriceCurrency, plan: PaidPlan): PlanPrice {
  return TABLE[currency][plan];
}

export function formatMoney(amount: number, currency: PriceCurrency): string {
  if (amount === 0) {
    if (currency === "PKR") return "Rs. 0";
    return currency === "AUD" ? "A$0" : "$0";
  }
  if (currency === "PKR") {
    return `Rs. ${Math.round(amount).toLocaleString("en-US")}`;
  }
  const digits = amount.toFixed(2);
  return currency === "AUD" ? `A$${digits}` : `$${digits}`;
}

export function formatLaunchPrice(currency: PriceCurrency, plan: PaidPlan): string {
  return formatMoney(planPrice(currency, plan).launch, currency);
}

export function formatRegularPrice(currency: PriceCurrency, plan: PaidPlan): string {
  return formatMoney(planPrice(currency, plan).regular, currency);
}

export function yearlyMonthlyEquivalent(currency: PriceCurrency): string {
  return formatMoney(planPrice(currency, "yearly").launch / 12, currency);
}

export function yearlySavePercent(currency: PriceCurrency): number {
  const monthlyYear = planPrice(currency, "monthly").launch * 12;
  const yearly = planPrice(currency, "yearly").launch;
  if (monthlyYear <= 0) return 0;
  return Math.round((1 - yearly / monthlyYear) * 100);
}
