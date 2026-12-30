"use client";

import { useEffect, useState } from "react";
import { currencyForGateway } from "@/lib/payment-currency";
import { CURRENCY_CHANGED_EVENT } from "@/lib/display-currency";

// For a USD-priced flow with no per-item currency of its own (membership
// plans — see PLAN_PRICING/getMembershipPricing, which are bare USD
// numbers) — detects the visitor's selected/region currency and the USD -> that
// rate, via /api/v1/currency/context (re-syncs immediately when the user
// switches language or currency in the Navbar).
export function useVisitorCurrency(gateway?: string | null) {
  const [currency, setCurrency] = useState("USD");
  const [rate, setRate] = useState(1);

  useEffect(() => {
    let active = true;
    const load = () => {
      fetch("/api/v1/currency/context?currency=USD", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (!active) return;
          setCurrency(json?.data?.visitorCurrency ?? "USD");
          setRate(json?.data?.usdRate ?? 1);
        })
        .catch(() => {
          if (!active) return;
          setCurrency("USD");
          setRate(1);
        });
    };
    load();
    window.addEventListener(CURRENCY_CHANGED_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener(CURRENCY_CHANGED_EVENT, load);
    };
  }, []);

  // Pass the selected payment method: PayPal / Pay Later are USD, Razorpay uses the region currency.
  const usd = currencyForGateway(currency, gateway) === "USD" && currency !== "USD";
  return usd ? { currency: "USD", rate: 1, regionCurrency: currency } : { currency, rate, regionCurrency: currency };
}
