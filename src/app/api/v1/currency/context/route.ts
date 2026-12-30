import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { prisma } from "@/lib/auth";
import { parseCurrencyCode, getCurrencySymbol } from "@/lib/currency";
import { resolveCurrencyContext, getExchangeRate, readPreferredCurrencyFromHeaders } from "@/lib/server/geo-currency";
import { getDisplaySymbol } from "@/lib/display-currency";

// Tells the checkout UI what currency to display/charge in for a given
// festival — the festival's own set currency, converted (best-effort, based
// on the visitor's detected country) into whatever currency that visitor is
// likely browsing from. Never fails hard: any detection/rate-lookup miss
// just falls back to the festival's own currency at a 1:1 rate.
//
// Pass either `currency` (a bare code the caller already knows) or `festival`
// (a slug) / `festivalId` — the latter two resolve the festival's own currency
// server-side so callers (cart, submission checkout) don't depend on a stale
// cart item carrying it.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("festival");
  const festivalId = searchParams.get("festivalId");

  let festivalCurrency = parseCurrencyCode(searchParams.get("currency"));
  if (!hasConfiguredDatabase()) {
    return NextResponse.json({
      data: {
        festivalCurrency,
        festivalSymbol: getCurrencySymbol(festivalCurrency),
        visitorCurrency: festivalCurrency,
        visitorSymbol: getCurrencySymbol(festivalCurrency),
        rate: 1,
        usdRate: 1,
        converted: false,
      },
    });
  }
  if (slug || festivalId) {
    const festival = await prisma.festival.findFirst({
      where: slug ? { slug } : { id: festivalId! },
      select: { currency: true },
    });
    if (festival) festivalCurrency = parseCurrencyCode(festival.currency);
  }

  const reqHeaders = await headers();
  const ctx = await resolveCurrencyContext(reqHeaders, festivalCurrency);
  const preferredDisplay = readPreferredCurrencyFromHeaders(reqHeaders);

  // Rate for USD-priced platform charges (e.g. the bundled membership upgrade
  // on submission checkout) so they can be shown in the same currency as the
  // festival's own fees. 1 when the visitor is already in USD or the lookup fails.
  const usdRate = ctx.visitorCurrency === "USD" ? 1 : (await getExchangeRate("USD", ctx.visitorCurrency)) ?? 1;

  const displayCurrency = preferredDisplay ?? ctx.visitorCurrency;
  const displayRate =
    displayCurrency === ctx.visitorCurrency
      ? ctx.rate
      : displayCurrency === ctx.festivalCurrency
      ? 1
      : (await getExchangeRate(ctx.festivalCurrency, displayCurrency)) ?? 1;
  const displayUsdRate =
    displayCurrency === "USD"
      ? 1
      : displayCurrency === ctx.visitorCurrency
      ? usdRate
      : (await getExchangeRate("USD", displayCurrency)) ?? 1;

  return NextResponse.json({
    data: {
      festivalCurrency: ctx.festivalCurrency,
      festivalSymbol: getCurrencySymbol(ctx.festivalCurrency),
      visitorCurrency: ctx.visitorCurrency,
      visitorSymbol: getCurrencySymbol(ctx.visitorCurrency),
      rate: ctx.rate,
      usdRate,
      converted: ctx.visitorCurrency !== ctx.festivalCurrency,
      displayCurrency,
      displaySymbol: getDisplaySymbol(displayCurrency),
      displayRate,
      displayUsdRate,
    },
  }, { headers: { "Cache-Control": "private, no-store" } });
}
