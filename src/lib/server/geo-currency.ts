// Best-effort "what currency should this visitor see prices in" detection —
// looks up the visitor's country from their IP (free, keyless geolocation
// API) and maps it to a currency, plus a small in-memory-cached exchange
// rate lookup (also free/keyless) to convert a festival's own currency into
// that visitor currency. Both external calls are wrapped so any failure
// (offline, rate-limited, localhost IP) just falls back to "no conversion" —
// this is a display/UX nicety, never a hard dependency for checkout to work.
import { currencyForCountry, isSupportedCurrency } from "@/lib/currency";
import { CURRENCY_COOKIE, EUROPEAN_EUR_FALLBACK_COUNTRIES, currencyForLocale, isSupportedDisplayCurrency } from "@/lib/display-currency";
import { LOCALE_COOKIE, isSupportedLocale } from "@/lib/i18n/locales";

function getClientIp(h: Headers): string | null {
  // This app is fronted by Cloudflare, which sets CF-Connecting-IP to the
  // real visitor IP it terminated the connection from — authoritative,
  // unlike X-Forwarded-For's leftmost entry, which any hop before Cloudflare
  // (an ISP's transparent proxy, a browser extension, etc.) could set to
  // something else before Cloudflare appends the real IP after it.
  const cfConnectingIp = h.get("cf-connecting-ip");
  if (cfConnectingIp) return cfConnectingIp.trim();
  const forwardedFor = h.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  const realIp = h.get("x-real-ip");
  return realIp ? realIp.trim() : null;
}

async function fetchWithTimeout(url: string, ms: number): Promise<Response | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    return res.ok ? res : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

const countryCache = new Map<string, { country: string | null; fetchedAt: number }>();
const COUNTRY_TTL_MS = 60 * 60 * 1000;

// Detects the visitor's ISO-3166 alpha-2 country code from their request IP.
// Returns null for private/local IPs (dev) or when the lookup fails.
export async function detectVisitorCountry(headers: Headers): Promise<string | null> {
  const ip = getClientIp(headers);
  // On a local dev machine the request IP is loopback/private (::1, 127.x, 192.168.x ...) and can't be
  // geolocated — look up this machine's own public IP instead, so local testing behaves like a real visitor.
  // (Never in production: there a private IP is not a real visitor, and the server's own IP would be wrong.)
  const isPrivateIp = !!ip && /^(::1$|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|fe80:|::ffff:127\.)/i.test(ip);
  const lookupIp = process.env.NODE_ENV !== "production" && isPrivateIp ? null : ip;
  const cacheKey = lookupIp ?? "__self__";
  const cached = countryCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < COUNTRY_TTL_MS) return cached.country;
  const path = lookupIp ? `https://ipwho.is/${encodeURIComponent(lookupIp)}` : "https://ipwho.is/";
  const res = await fetchWithTimeout(path, 2500);
  if (!res) {
    countryCache.set(cacheKey, { country: null, fetchedAt: Date.now() });
    return null;
  }
  const json = await res.json().catch(() => null);
  const code = json?.success && json?.country_code ? String(json.country_code).toUpperCase() : null;
  countryCache.set(cacheKey, { country: code, fetchedAt: Date.now() });
  return code;
}

export async function detectVisitorCurrency(headers: Headers): Promise<string | null> {
  const country = await detectVisitorCountry(headers);
  return currencyForCountry(country);
}

type CachedRates = { rates: Record<string, number>; fetchedAt: number };
const rateCache = new Map<string, CachedRates>();
const RATE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours — these are daily-updated rates anyway

async function getRatesForBase(base: string): Promise<Record<string, number> | null> {
  const cached = rateCache.get(base);
  if (cached && Date.now() - cached.fetchedAt < RATE_TTL_MS) return cached.rates;

  const res = await fetchWithTimeout(`https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`, 3000);
  if (!res) return cached?.rates ?? null;
  const json = await res.json().catch(() => null);
  if (json?.result !== "success" || !json?.rates) return cached?.rates ?? null;

  const rates = json.rates as Record<string, number>;
  rateCache.set(base, { rates, fetchedAt: Date.now() });
  return rates;
}

// A single quote snapshot feeds the entire display selector. Do not offer
// old estimates when a refresh after the cache window fails.
export async function planRateSnapshot() {
  await getRatesForBase("USD");
  const snapshot = rateCache.get("USD");
  if (!snapshot || Date.now() - snapshot.fetchedAt >= RATE_TTL_MS) return null;
  return snapshot;
}

// Returns how many units of `to` one unit of `from` is worth, or null if the
// rate couldn't be fetched (caller should treat this as "don't convert").
export async function getExchangeRate(from: string, to: string): Promise<number | null> {
  if (from === to) return 1;
  const rates = await getRatesForBase(from);
  if (!rates || typeof rates[to] !== "number") return null;
  return rates[to];
}

export type CurrencyContext = {
  festivalCurrency: string;
  visitorCurrency: string;
  rate: number;
};

// The one call the checkout flow needs: given the festival's own currency
// code, figure out what the visitor should see/pay in, and at what rate.
// Falls back to the festival's own currency (rate 1) when detection or the
// rate lookup fails; visitors from a country whose currency we don't support
// are shown (and charged) USD.
export function readPreferredCurrencyFromHeaders(h: Headers): string | null {
  const cookieHeader = h.get("cookie") ?? "";
  const curMatch = cookieHeader.match(new RegExp(`(?:^|;\\s*)${CURRENCY_COOKIE}=([^;]+)`));
  if (curMatch) {
    const code = decodeURIComponent(curMatch[1]).trim().toUpperCase();
    if (isSupportedDisplayCurrency(code)) return code;
  }
  const localeMatch = cookieHeader.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([^;]+)`));
  if (localeMatch) {
    const locale = decodeURIComponent(localeMatch[1]).trim();
    if (isSupportedLocale(locale)) return currencyForLocale(locale);
  }
  return null;
}

export function resolveCountryFallbackCurrency(country: string | null): string | null {
  if (!country) return null;
  const upper = country.toUpperCase();
  const direct = currencyForCountry(upper);
  if (direct) return direct;
  if (EUROPEAN_EUR_FALLBACK_COUNTRIES.has(upper)) return "EUR";
  return null;
}

export async function resolveCurrencyContext(headers: Headers, festivalCurrency: string): Promise<CurrencyContext> {
  // Deterministic language/currency rule globally: default is ALWAYS USD regardless
  // of visitor IP location unless the user chose a language/currency cookie.
  const preferred = readPreferredCurrencyFromHeaders(headers) ?? "USD";
  const target = isSupportedCurrency(preferred) ? preferred : "USD";
  if (target === festivalCurrency) {
    return { festivalCurrency, visitorCurrency: festivalCurrency, rate: 1 };
  }
  const rate = await getExchangeRate(festivalCurrency, target);
  if (rate === null) {
    return { festivalCurrency, visitorCurrency: festivalCurrency, rate: 1 };
  }
  return { festivalCurrency, visitorCurrency: target, rate };
}
