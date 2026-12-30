"use client";

import { getCurrencySymbol, parseCurrencyCode } from "@/lib/currency";
import { useCurrency } from "@/context/CurrencyContext";

// Converts a fee string already formatted in the festival's own currency
// (e.g. "$25") into the visitor's active display currency (e.g. "¥4,047" or
// "₹2,323.66") using the live CurrencyContext rates (all 16 currencies).
// Non-numeric strings ("Free", "—") and unavailable rates stay unchanged.
export function useFeeConverter(festivalCurrency: string | undefined) {
  const base = parseCurrencyCode(festivalCurrency);
  const { formatConverted, currency } = useCurrency();

  return (fee: string): string => {
    if (currency === base) return fee;
    const trimmed = fee.trim();
    const symbol = getCurrencySymbol(base);
    if (!trimmed.startsWith(symbol)) return fee;
    const num = Number(trimmed.replace(symbol, "").replace(/,/g, ""));
    if (!Number.isFinite(num) || num <= 0) return fee;
    return formatConverted(num, base);
  };
}
