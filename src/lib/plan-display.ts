import { currencyForCountry, CURRENCY_SYMBOLS } from "./currency";

// This list only controls estimates. Settlement, payouts and the festival
// currency picker retain their own existing allowlists.
export const PLAN_DISPLAY_SYMBOLS: Readonly<Record<string, string>> = {
  ...CURRENCY_SYMBOLS, CNY: "CN¥", CHF: "CHF ", HKD: "HK$", MYR: "RM",
};
const additionalCountries: Record<string, string> = { CN: "CNY", CH: "CHF", LI: "CHF", HK: "HKD", MY: "MYR" };

export function displayRates(values: Record<string, unknown> = {}) {
  const rates: Record<string, number> = { USD: 1 };
  for (const code of Object.keys(PLAN_DISPLAY_SYMBOLS)) {
    const value = values[code];
    if (code !== "USD" && typeof value === "number" && Number.isFinite(value) && value > 0) rates[code] = value;
  }
  return rates;
}

export function planCurrencyForCountry(country: string | null, rates: Record<string, number>) {
  const region = country?.trim().toUpperCase() ?? "";
  const code = additionalCountries[region] ?? currencyForCountry(region);
  return code && rates[code] > 0 && Number.isFinite(rates[code]) ? code : "USD";
}

export function planMoney(usd: number, currency: string, rate: number) {
  const decimals = currency === "JPY" || currency === "KRW" ? 0 : 2;
  return PLAN_DISPLAY_SYMBOLS[currency] + (usd * rate).toFixed(decimals);
}

export function annualSavings(price: { monthly: number; annual: number }) {
  return price.monthly > 0 && price.annual > 0 && price.annual < price.monthly
    ? Math.round(100 * (1 - price.annual / price.monthly)) : 0;
}
