"use client";

import { useEffect, useRef, useState } from "react";
import { DISPLAY_CURRENCIES } from "@/lib/display-currency";
import { useCurrency } from "@/context/CurrencyContext";

export default function CurrencySwitcher({ mode = "dropdown" }: { mode?: "dropdown" | "mobile" }) {
  const { currency, symbol, setCurrency } = useCurrency();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mode !== "dropdown") return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [mode]);

  if (mode === "mobile") {
    return (
      <div className="flex items-center justify-between py-1">
        <span className="text-sm font-semibold text-slate-900 dark:text-white">
          Currency
        </span>
        <select
          aria-label="Currency"
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className="bg-transparent border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-red dark:bg-slate-900 font-medium max-w-[190px]"
        >
          {DISPLAY_CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} ({c.symbol.trim()}) — {c.country}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div ref={ref} className="relative z-50">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Display currency: ${currency}`}
        className="text-nav-contrast flex items-center gap-1 rounded-full px-2 py-1.5 text-[12px] font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
      >
        <span>{symbol.trim()}</span>
        <span>{currency}</span>
        <svg className="w-3 h-3 opacity-70" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-1.5 w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-1.5 z-50 max-h-72 overflow-y-auto">
          {DISPLAY_CURRENCIES.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => {
                setCurrency(c.code);
                setOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 text-left px-3 py-2 text-xs rounded-lg font-semibold transition-colors cursor-pointer ${
                c.code === currency
                  ? "bg-red/10 text-red"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80"
              }`}
            >
              <span>
                <span className="font-black mr-1.5">{c.code}</span>
                <span className="opacity-75 font-medium">{c.country}</span>
              </span>
              <span className="font-mono opacity-80">{c.symbol.trim()}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
