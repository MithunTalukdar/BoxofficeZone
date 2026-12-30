"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  CURRENCY_CHANGED_EVENT,
  convertDisplayAmount,
  currencyForLocale,
  dispatchCurrencyChange,
  formatDisplayMoney,
  getDisplaySymbol,
  isSupportedDisplayCurrency,
  normalizeDisplayCurrency,
  writeCurrencyCookie,
} from "@/lib/display-currency";
import { displayRates } from "@/lib/plan-display";

type CurrencyContextValue = {
  currency: string;
  symbol: string;
  detectedCurrency: string;
  rates: Record<string, number>;
  loading: boolean;
  hasExplicitChoice: boolean;
  setCurrency: (code: string) => void;
  applyLocaleCurrency: (locale: string) => void;
  convertAmount: (amount: number, fromCurrency?: string | null) => { amount: number; currency: string; converted: boolean };
  formatConverted: (amount: number, fromCurrency?: string | null) => string;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({
  initialCurrency,
  children,
}: {
  initialCurrency: string | null;
  children: React.ReactNode;
}) {
  const validInitial = initialCurrency && isSupportedDisplayCurrency(initialCurrency)
    ? initialCurrency.toUpperCase()
    : "USD";
  const [explicitCurrency, setExplicitCurrency] = useState<string>(validInitial);
  const [detectedCurrency, setDetectedCurrency] = useState<string>("USD");
  const [rates, setRates] = useState<Record<string, number>>({ USD: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/currency/rates", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (controller.signal.aborted || !json?.data) return;
        const available = displayRates(json.data.rates ?? {});
        setRates(available);
        const geo = json.data.detectedCurrency ?? json.data.visitorCurrency;
        if (typeof geo === "string" && isSupportedDisplayCurrency(geo) && geo.toUpperCase() in available) {
          setDetectedCurrency(geo.toUpperCase());
        } else {
          setDetectedCurrency("USD");
        }
      })
      .catch(() => {
        // USD remains available offline.
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const onCurrencyChange = (e: Event) => {
      const detail = (e as CustomEvent<{ currency?: string }>).detail;
      if (detail?.currency && isSupportedDisplayCurrency(detail.currency)) {
        setExplicitCurrency(detail.currency.toUpperCase());
      }
    };
    window.addEventListener(CURRENCY_CHANGED_EVENT, onCurrencyChange);
    return () => window.removeEventListener(CURRENCY_CHANGED_EVENT, onCurrencyChange);
  }, []);

  const setCurrency = useCallback((code: string) => {
    if (!isSupportedDisplayCurrency(code)) return;
    const normalized = code.toUpperCase();
    writeCurrencyCookie(normalized);
    setExplicitCurrency(normalized);
    dispatchCurrencyChange(normalized, "manual");
  }, []);

  const applyLocaleCurrency = useCallback((locale: string) => {
    const mapped = currencyForLocale(locale);
    writeCurrencyCookie(mapped);
    setExplicitCurrency(mapped);
    dispatchCurrencyChange(mapped, "locale");
  }, []);

  const activeCurrency = useMemo(() => {
    // Always follow the selected language/currency (default USD regardless of visitor IP).
    const normalized = normalizeDisplayCurrency(explicitCurrency);
    if (normalized === "USD") return "USD";
    if (loading || normalized in rates) return normalized;
    return "USD";
  }, [explicitCurrency, rates, loading]);

  const convertAmount = useCallback(
    (amount: number, fromCurrency?: string | null) =>
      convertDisplayAmount(amount, fromCurrency, activeCurrency, rates),
    [activeCurrency, rates],
  );

  const formatConverted = useCallback(
    (amount: number, fromCurrency?: string | null) => {
      const res = convertDisplayAmount(amount, fromCurrency, activeCurrency, rates);
      return formatDisplayMoney(res.amount, res.currency);
    },
    [activeCurrency, rates],
  );

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency: activeCurrency,
      symbol: getDisplaySymbol(activeCurrency),
      detectedCurrency,
      rates,
      loading,
      hasExplicitChoice: true,
      setCurrency,
      applyLocaleCurrency,
      convertAmount,
      formatConverted,
    }),
    [activeCurrency, detectedCurrency, rates, loading, setCurrency, applyLocaleCurrency, convertAmount, formatConverted],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      currency: "USD",
      symbol: "$",
      detectedCurrency: "USD",
      rates: { USD: 1 },
      loading: false,
      hasExplicitChoice: false,
      setCurrency: () => {},
      applyLocaleCurrency: () => {},
      convertAmount: (amount, from) => ({ amount, currency: from ?? "USD", converted: false }),
      formatConverted: (amount, from) => formatDisplayMoney(amount, from ?? "USD"),
    };
  }
  return ctx;
}
