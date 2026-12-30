import { getExchangeRate } from "@/lib/server/geo-currency";
import { parseCurrencyCode } from "@/lib/currency";

// Ticket orders are stored in the *buyer's* checkout currency (see
// POST /api/v1/tickets/purchase), which can differ from the festival's own
// currency. The organizer dashboard always shows money in the festival's
// currency, so this builds a converter from any order currency to it using a
// live rate (one lookup per distinct currency). Display-only — the stored
// amounts and the actual refunds/payouts are untouched. Falls back to the
// unconverted amount if a rate can't be resolved.
export async function makeFestivalCurrencyConverter(festivalCurrency: string, orderCurrencies: string[]) {
  const target = parseCurrencyCode(festivalCurrency);
  const rates = new Map<string, number>([[target, 1]]);
  await Promise.all(
    [...new Set(orderCurrencies.map(parseCurrencyCode))]
      .filter((c) => c !== target)
      .map(async (c) => {
        rates.set(c, (await getExchangeRate(c, target)) ?? 1);
      }),
  );
  return (amount: number, from: string) => Math.round(amount * (rates.get(parseCurrencyCode(from)) ?? 1) * 100) / 100;
}
