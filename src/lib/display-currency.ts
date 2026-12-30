export const CURRENCY_COOKIE = "boz_currency";
export const CURRENCY_CHANGED_EVENT = "boz:currency-change";

export type DisplayCurrencyInfo = {
  code: string;
  symbol: string;
  country: string;
  decimals: 0 | 2;
};

export const DISPLAY_CURRENCIES: readonly DisplayCurrencyInfo[] = [
  { code: "USD", symbol: "$", country: "United States / Default", decimals: 2 },
  { code: "EUR", symbol: "€", country: "Europe", decimals: 2 },
  { code: "GBP", symbol: "£", country: "United Kingdom", decimals: 2 },
  { code: "JPY", symbol: "¥", country: "Japan", decimals: 0 },
  { code: "CAD", symbol: "C$", country: "Canada", decimals: 2 },
  { code: "AUD", symbol: "A$", country: "Australia", decimals: 2 },
  { code: "AED", symbol: "د.إ", country: "UAE", decimals: 2 },
  { code: "KRW", symbol: "₩", country: "South Korea", decimals: 0 },
  { code: "INR", symbol: "₹", country: "India", decimals: 2 },
  { code: "SGD", symbol: "S$", country: "Singapore", decimals: 2 },
  { code: "ZAR", symbol: "R", country: "South Africa", decimals: 2 },
  { code: "BRL", symbol: "R$", country: "Brazil", decimals: 2 },
  { code: "CNY", symbol: "CN¥", country: "China", decimals: 2 },
  { code: "CHF", symbol: "CHF ", country: "Switzerland", decimals: 2 },
  { code: "HKD", symbol: "HK$", country: "Hong Kong", decimals: 2 },
  { code: "MYR", symbol: "RM", country: "Malaysia", decimals: 2 },
] as const;

export const DISPLAY_CURRENCY_MAP: Readonly<Record<string, DisplayCurrencyInfo>> = Object.fromEntries(
  DISPLAY_CURRENCIES.map((c) => [c.code, c]),
);

// Maps each UI locale to its default display currency. Languages whose local
// currency is not in the 16 supported currencies (e.g. tr/TRY, ru/RUB) fall back to USD.
export const LOCALE_DEFAULT_CURRENCY: Readonly<Record<string, string>> = {
  en: "USD",
  de: "EUR",
  fr: "EUR",
  es: "EUR",
  zh: "CNY",
  ar: "AED",
  "pt-BR": "BRL",
  ja: "JPY",
  ko: "KRW",
  ms: "MYR",
  tr: "USD",
  ru: "USD",
};

// European non-Eurozone countries that receive continental EUR fallback when
// no local supported currency applies (CH/LI -> CHF, GB -> GBP handled first).
export const EUROPEAN_EUR_FALLBACK_COUNTRIES = new Set([
  "PL", "CZ", "HU", "RO", "BG", "DK", "SE", "NO", "IS",
  "UA", "RS", "BA", "AL", "MK", "ME", "MD", "XK", "AD", "MC", "SM", "VA",
]);

export function isSupportedDisplayCurrency(code: string | null | undefined): code is string {
  if (!code) return false;
  return code.trim().toUpperCase() in DISPLAY_CURRENCY_MAP;
}

export function normalizeDisplayCurrency(code: string | null | undefined): string {
  const upper = code?.trim().toUpperCase();
  return upper && upper in DISPLAY_CURRENCY_MAP ? upper : "USD";
}

export function currencyForLocale(locale: string | null | undefined): string {
  if (!locale) return "USD";
  return LOCALE_DEFAULT_CURRENCY[locale] ?? "USD";
}

export function getDisplaySymbol(code: string | null | undefined): string {
  const normalized = normalizeDisplayCurrency(code);
  return DISPLAY_CURRENCY_MAP[normalized]?.symbol ?? "$";
}

export function formatDisplayMoney(amount: number, code: string | null | undefined): string {
  const normalized = normalizeDisplayCurrency(code);
  const info = DISPLAY_CURRENCY_MAP[normalized] ?? DISPLAY_CURRENCY_MAP.USD;
  const abs = Math.abs(amount).toFixed(info.decimals);
  return amount < 0 ? `-${info.symbol}${abs}` : `${info.symbol}${abs}`;
}

export function convertDisplayAmount(
  amount: number,
  fromCurrency: string | null | undefined,
  toCurrency: string | null | undefined,
  rates: Readonly<Record<string, number>>,
): { amount: number; currency: string; converted: boolean } {
  const from = (fromCurrency ?? "USD").trim().toUpperCase().match(/^([A-Z]{3})/)?.[1] ?? "USD";
  const to = normalizeDisplayCurrency(toCurrency);
  if (!Number.isFinite(amount) || from === to) {
    return { amount, currency: from, converted: false };
  }
  const fromRate = from === "USD" ? 1 : rates[from];
  const toRate = to === "USD" ? 1 : rates[to];
  if (
    typeof fromRate !== "number" ||
    !Number.isFinite(fromRate) ||
    fromRate <= 0 ||
    typeof toRate !== "number" ||
    !Number.isFinite(toRate) ||
    toRate <= 0
  ) {
    return { amount, currency: from, converted: false };
  }
  return {
    amount: (amount / fromRate) * toRate,
    currency: to,
    converted: true,
  };
}

export function writeCurrencyCookie(code: string) {
  if (typeof document === "undefined") return;
  const normalized = normalizeDisplayCurrency(code);
  document.cookie = `${CURRENCY_COOKIE}=${normalized}; path=/; max-age=31536000; SameSite=Lax`;
}

export function readCurrencyCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)boz_currency=([^;]+)/);
  if (!match) return null;
  const value = decodeURIComponent(match[1]).trim().toUpperCase();
  return isSupportedDisplayCurrency(value) ? value : null;
}

export function dispatchCurrencyChange(currency: string, source: "manual" | "locale") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(CURRENCY_CHANGED_EVENT, {
      detail: { currency: normalizeDisplayCurrency(currency), source },
    }),
  );
}
