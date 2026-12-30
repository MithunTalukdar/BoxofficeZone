"use client";

import { useEffect, useState } from "react";
import { annualSavings, displayRates, PLAN_DISPLAY_SYMBOLS, planMoney } from "@/lib/plan-display";
import { CURRENCY_CHANGED_EVENT, isSupportedDisplayCurrency, writeCurrencyCookie } from "@/lib/display-currency";

type Billing = "monthly" | "annual";

export function usePlanCurrency() {
  const [rates, setRates] = useState<Record<string, number>>({ USD: 1 });
  const [detected, setDetected] = useState("USD");
  const [chosen, setChosenState] = useState<string>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/currency/rates", { signal: controller.signal })
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        if (controller.signal.aborted || !json?.data) return;
        const available = displayRates(json.data.rates ?? {});
        setRates(available);
        if (Object.keys(available).includes(json.data.visitorCurrency)) setDetected(json.data.visitorCurrency);
        if (typeof json.data.preferredCurrency === "string" && Object.keys(available).includes(json.data.preferredCurrency)) {
          setChosenState(json.data.preferredCurrency);
        }
      })
      .catch(() => { /* The base USD price is always available. */ })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const onCurrencyChange = (e: Event) => {
      const detail = (e as CustomEvent<{ currency?: string }>).detail;
      if (detail?.currency && isSupportedDisplayCurrency(detail.currency)) {
        setChosenState(detail.currency.toUpperCase());
      }
    };
    window.addEventListener(CURRENCY_CHANGED_EVENT, onCurrencyChange);
    return () => window.removeEventListener(CURRENCY_CHANGED_EVENT, onCurrencyChange);
  }, []);

  const setChosen = (value: string) => {
    setChosenState(value);
    if (isSupportedDisplayCurrency(value)) {
      writeCurrencyCookie(value);
      window.dispatchEvent(new CustomEvent(CURRENCY_CHANGED_EVENT, { detail: { currency: value.toUpperCase(), source: "manual" } }));
    }
  };

  const options = Object.keys(rates);
  const currency = chosen && options.includes(chosen) ? chosen : detected;
  return { currency, rate: rates[currency], options, setChosen, loading };
}

export function PlanDisplayControls({ display, billing, setBilling }: {
  display: ReturnType<typeof usePlanCurrency>;
  billing: Billing;
  setBilling: (value: Billing) => void;
}) {
  const { currency, options, setChosen, loading } = display;
  return (
    <div className="flex flex-col items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
        <div className="flex items-center gap-3 font-semibold">
          Monthly
          <button type="button" role="switch" aria-checked={billing === "annual"} aria-label="Annual billing"
            onClick={() => setBilling(billing === "annual" ? "monthly" : "annual")}
            className={`inline-flex h-6 w-11 rounded-full border-2 border-transparent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500 ${billing === "annual" ? "bg-primary" : "bg-slate-500"}`}>
            <span className={`h-5 w-5 rounded-full bg-white shadow motion-safe:transition-transform ${billing === "annual" ? "translate-x-5" : ""}`} />
          </button>
          Annual
        </div>
        <label className="flex items-center gap-2 text-xs font-bold">
          Currency
          <select aria-label="Show prices in" value={currency} onChange={event => setChosen(event.target.value)}
            disabled={loading || options.length === 1}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900">
            {options.map(code => <option key={code} value={code}>{PLAN_DISPLAY_SYMBOLS[code]} {code}</option>)}
          </select>
        </label>
      </div>
      <p role="status" className="max-w-lg text-center text-xs leading-5 text-slate-600 dark:text-slate-300">
        {loading ? "Checking local prices…" : options.length === 1 ? "Exchange rates unavailable. Showing USD." :
          "Estimates in " + currency + ". Your payment method determines the currency charged at checkout."}
      </p>
    </div>
  );
}

export function PlanPrice({ price, currency, rate, billing }: {
  price: Record<Billing, number>; currency: string; rate: number; billing: Billing;
}) {
  const savings = billing === "annual" ? annualSavings(price) : 0;
  return (
    <div className="mb-5">
      <p className="break-words text-3xl font-black text-slate-900 dark:text-white">
        {price[billing] === 0 ? "Free" : planMoney(price[billing], currency, rate)}
        {price[billing] > 0 && <span className="text-xs font-medium text-slate-600 dark:text-slate-300"> / month</span>}
      </p>
      {price[billing] > 0 && (
        <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          {planMoney(price[billing] * 12, currency, rate)} total / year · billed {billing === "annual" ? "yearly" : "monthly"}
          {savings > 0 && <span className="ml-2 text-emerald-700 dark:text-emerald-300">Save {savings}%</span>}
        </p>
      )}
    </div>
  );
}
