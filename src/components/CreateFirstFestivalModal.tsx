"use client";

import { useState } from "react";
import { COUNTRIES } from "@/lib/geo-lists";
import { CURRENCY_LABELS } from "@/lib/currency";

function IconX() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function slugifyPreview(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Currency an organizer in each country most likely uses — only for the
// currencies in CURRENCY_LABELS; any other country keeps the current pick.
const EURO_COUNTRIES = [
  "Austria", "Belgium", "Croatia", "Cyprus", "Estonia", "Finland", "France", "Germany", "Greece",
  "Ireland", "Italy", "Latvia", "Lithuania", "Luxembourg", "Malta", "Netherlands", "Portugal",
  "Slovakia", "Slovenia", "Spain",
];
const CURRENCY_BY_COUNTRY: Record<string, string> = {
  "United States": "USD", "United Kingdom": "GBP", Japan: "JPY", Canada: "CAD", Australia: "AUD",
  "United Arab Emirates": "AED", "South Korea": "KRW", India: "INR", Singapore: "SGD",
  "South Africa": "ZAR", Brazil: "BRL",
  ...Object.fromEntries(EURO_COUNTRIES.map((c) => [c, "EUR"])),
};

function currencyLabelForCountry(country: string): string | null {
  const code = CURRENCY_BY_COUNTRY[country];
  return code ? CURRENCY_LABELS.find((l) => l.startsWith(`${code} `)) ?? null : null;
}

export type FirstFestivalDetails = {
  name: string;
  city: string;
  country: string;
  currency: string;
  phone: string;
};

interface CreateFirstFestivalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (details: FirstFestivalDetails) => Promise<void>;
  submitting: boolean;
}

const PHONE_RE = /^[+()\d\s-]{6,20}$/;
const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

export default function CreateFirstFestivalModal({ isOpen, onClose, onSubmit, submitting }: CreateFirstFestivalModalProps) {
  const [festivalName, setFestivalName] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [currency, setCurrency] = useState<string>("USD ($)");
  const [currencyTouched, setCurrencyTouched] = useState(false);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const slug = slugifyPreview(festivalName) || "your-festival-name";
  const canSubmit = !!festivalName.trim() && !!city.trim() && !!country && !submitting;

  const handleCountryChange = (value: string) => {
    setCountry(value);
    if (!currencyTouched) {
      const label = currencyLabelForCountry(value);
      if (label) setCurrency(label);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    if (phone.trim() && !PHONE_RE.test(phone.trim())) {
      setError("Enter a valid phone number, or leave it blank.");
      return;
    }
    setError("");
    try {
      await onSubmit({ name: festivalName.trim(), city: city.trim(), country, currency, phone: phone.trim() });
    } catch {
      setError("We couldn't create your festival. Please try again.");
    }
  };

  return (
    <div
      data-onboarding=""
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-md" />

      <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto glass rounded-lg shadow-2xl">
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between mb-1">
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Name Your Festival</h2>
            {!submitting && (
              <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors" aria-label="Close">
                <IconX />
              </button>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            You&apos;re setting up your first festival as an organizer. Give it a name and tell us where it&apos;s based — you can change everything later from Manage Festival.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={labelCls}>Festival Name</label>
              <input
                type="text"
                autoFocus
                value={festivalName}
                onChange={(e) => setFestivalName(e.target.value)}
                placeholder="e.g. Sundance Film Festival"
                className={inputCls}
              />
              <p className="text-[11px] text-slate-400 mt-2">
                Your festival URL will be{" "}
                <span className="font-mono text-slate-500 dark:text-slate-300">boxofficezone.com/festivals/{slug}</span>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>City</label>
                <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Kolkata" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Country</label>
                <select value={country} onChange={(e) => handleCountryChange(e.target.value)} className={inputCls}>
                  <option value="">Select country</option>
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Currency</label>
                <select
                  value={currency}
                  onChange={(e) => { setCurrency(e.target.value); setCurrencyTouched(true); }}
                  className={inputCls}
                >
                  {CURRENCY_LABELS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Phone No <span className="font-normal text-slate-400">(optional)</span></label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 00000 00000" className={inputCls} />
              </div>
            </div>

            {error && <p className="text-xs font-semibold text-red-500">{error}</p>}

            <button
              type="submit"
              disabled={!canSubmit}
              className="btn-red w-full mt-2 py-3 text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? "Creating Your Festival…" : "Continue"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
