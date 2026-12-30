// Single source of truth for currency codes/symbols used across the app.
// Organizer-facing dropdowns (Manage Festival, Create Ticket) store the
// picked value as a whole "CODE (symbol)" label (e.g. "INR (₹)"); everything
// downstream — checkout, receipts, invoices, emails — only ever needs the
// bare ISO code and its symbol, so this module is the one place that knows
// how to go between the two.

// The organizer-facing currency picker's allowed values — kept here so every
// dropdown reads from the same list instead of duplicating it.
export const CURRENCY_LABELS = [
  "USD ($)", "EUR (€)", "GBP (£)", "JPY (¥)", "CAD (C$)", "AUD (A$)",
  "AED (د.إ)", "KRW (₩)", "INR (₹)", "SGD (S$)", "ZAR (R)", "BRL (R$)",
] as const;

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$", EUR: "€", GBP: "£", JPY: "¥", CAD: "C$", AUD: "A$",
  AED: "د.إ", KRW: "₩", INR: "₹", SGD: "S$", ZAR: "R", BRL: "R$",
};

// Currencies that are never shown with decimal places.
const ZERO_DECIMAL_CURRENCIES = new Set(["JPY", "KRW"]);

// A festival's `currency` field may be stored either as the picker's whole
// label ("INR (₹)") or, from any place that already writes a bare code, as
// just "INR" — this normalizes either into the bare 3-letter ISO code.
export function parseCurrencyCode(raw: string | null | undefined): string {
  if (!raw) return "USD";
  const codeMatch = raw.trim().match(/^([A-Za-z]{3})\b/);
  if (codeMatch) return codeMatch[1].toUpperCase();
  return "USD";
}

export function getCurrencySymbol(raw: string | null | undefined): string {
  const code = parseCurrencyCode(raw);
  return CURRENCY_SYMBOLS[code] ?? `${code} `;
}

export function formatMoney(amount: number, raw: string | null | undefined): string {
  const code = parseCurrencyCode(raw);
  const symbol = CURRENCY_SYMBOLS[code] ?? `${code} `;
  const decimals = ZERO_DECIMAL_CURRENCIES.has(code) ? 0 : 2;
  const abs = Math.abs(amount).toFixed(decimals);
  return amount < 0 ? `-${symbol}${abs}` : `${symbol}${abs}`;
}

// Maps an ISO-3166 alpha-2 country code to the currency a visitor from that
// country most likely expects to see/pay in — only covers countries for the
// currencies this app's organizer currency picker actually offers (see
// CURRENCY_LABELS above); anything else falls back to the festival's own
// currency (no conversion).
export const COUNTRY_CURRENCY: Record<string, string> = {
  US: "USD",
  GB: "GBP",
  JP: "JPY",
  CA: "CAD",
  AU: "AUD",
  KR: "KRW",
  IN: "INR",
  SG: "SGD",
  ZA: "ZAR",
  BR: "BRL",
  AE: "AED",
  // Eurozone
  DE: "EUR", FR: "EUR", IT: "EUR", ES: "EUR", NL: "EUR", BE: "EUR",
  AT: "EUR", IE: "EUR", PT: "EUR", FI: "EUR", GR: "EUR", LU: "EUR",
  SK: "EUR", SI: "EUR", EE: "EUR", LV: "EUR", LT: "EUR", CY: "EUR",
  MT: "EUR", HR: "EUR",
};

export function currencyForCountry(countryCode: string | null | undefined): string | null {
  if (!countryCode) return null;
  return COUNTRY_CURRENCY[countryCode.toUpperCase()] ?? null;
}

export function isSupportedCurrency(code: string | null | undefined): boolean {
  if (!code) return false;
  return code.toUpperCase() in CURRENCY_SYMBOLS;
}
