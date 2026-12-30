import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { displayRates, planCurrencyForCountry } from "@/lib/plan-display";
import { EUROPEAN_EUR_FALLBACK_COUNTRIES } from "@/lib/display-currency";
import { detectVisitorCountry, planRateSnapshot, readPreferredCurrencyFromHeaders } from "@/lib/server/geo-currency";

export async function GET() {
  const h = await headers();
  const [country, snapshot] = await Promise.all([detectVisitorCountry(h), planRateSnapshot()]);
  const rates = displayRates(snapshot?.rates);
  const rawDetected = planCurrencyForCountry(country, rates);
  const detectedCurrency =
    rawDetected === "USD" && country && EUROPEAN_EUR_FALLBACK_COUNTRIES.has(country.toUpperCase()) && rates.EUR > 0
      ? "EUR"
      : rawDetected;
  const preferred = readPreferredCurrencyFromHeaders(h);
  // Default display currency is ALWAYS USD globally; switching Language sets boz_currency/boz_locale.
  const visitorCurrency = preferred && preferred in rates ? preferred : "USD";

  return NextResponse.json({
    data: {
      visitorCurrency,
      detectedCurrency,
      preferredCurrency: preferred,
      rates,
      source: snapshot ? "open.er-api.com" : null,
      fetchedAt: snapshot ? new Date(snapshot.fetchedAt).toISOString() : null,
    },
  }, { headers: { "Cache-Control": "private, no-store" } });
}
