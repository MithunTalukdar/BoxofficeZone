"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";
import { useUser } from "@/context/UserContext";
import PayPalPayButton from "@/components/PayPalPayButton";
import RazorpayPayButton, { type RazorpayApproval } from "@/components/RazorpayPayButton";
import ExtraGatewayButtons from "@/components/payments/ExtraGatewayButtons";
import { getCurrencySymbol, formatMoney } from "@/lib/currency";
import { CURRENCY_CHANGED_EVENT } from "@/lib/display-currency";

type CurCtx = { visitorCurrency: string; visitorSymbol: string; rate: number; usdRate: number; converted: boolean };

function IconX() {
  return (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
function IconCoffee() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
      <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
      <line x1="6" y1="1" x2="6" y2="4" />
      <line x1="10" y1="1" x2="10" y2="4" />
      <line x1="14" y1="1" x2="14" y2="4" />
    </svg>
  );
}
function IconSpinner() {
  return (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconCheckSmall() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconArrowLeft() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  );
}
function IconWallet() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h6m-9 4h9a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
    </svg>
  );
}

const PRESET_AMOUNTS = [10, 25, 50, 100, 250];

type GatewayId = "wallet" | "razorpay" | "paypal";

const GATEWAY_INFO: Record<Exclude<GatewayId, "wallet">, { name: string; tagline: string; logo: ReactNode }> = {
  razorpay: {
    name: "Razorpay",
    tagline: "UPI, Cards, Net Banking, Wallets, EMI",
    logo: (
      <svg viewBox="0 0 120 32" className="h-6 w-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="4" width="24" height="24" rx="4" fill="#2E6EE1" />
        <path d="M6 22L12 10L18 22" stroke="white" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M8 18H16" stroke="white" strokeWidth="2" />
        <text x="30" y="22" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="14" fill="currentColor" className="fill-slate-800 dark:fill-white">Razorpay</text>
      </svg>
    ),
  },
  paypal: {
    name: "PayPal",
    tagline: "PayPal balance, Credit & Debit Cards, Bank Transfer",
    logo: (
      <svg viewBox="0 0 120 32" className="h-6 w-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
        <text x="0" y="22" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="14" fill="#003087">Pay</text>
        <text x="28" y="22" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="14" fill="#009cde">Pal</text>
      </svg>
    ),
  },
};

export default function DonationModal({ fest, open, onClose }: { fest: Festival; open: boolean; onClose: () => void }) {
  const t = usePageDict(pageDictionaries).donation;
  const { user } = useUser();
  // Wallet credit is always a USD balance (see /api/v1/creator/membership) —
  // only offered as a payment option when the festival's own currency is
  // USD too, so the "$X available" comparison below is never comparing
  // across currencies.
  const isUsdFestival = (fest.currency ?? "USD").toUpperCase() === "USD";

  // The amount entered/submitted is always in the festival's own currency —
  // Razorpay settles in it directly (see /api/v1/festivals/donate/razorpay/
  // create-order), and PayPal/the wallet convert it to USD server-side. This
  // only affects what's *shown*: region-aware display, same pattern as
  // ticket/submission checkout (see SubmitToFestivalModal).
  const [curCtx, setCurCtx] = useState<CurCtx>(() => {
    const code = fest.currency ?? "USD";
    return { visitorCurrency: code, visitorSymbol: getCurrencySymbol(code), rate: 1, usdRate: 1, converted: false };
  });
  // `n` is a festival-currency amount; returns a converted, symbolised string.
  const fmt = (n: number) => formatMoney(n * curCtx.rate, curCtx.visitorCurrency);
  // `n` is a USD amount (the wallet balance, always USD).
  const fmtUsd = (n: number) => formatMoney(n * curCtx.usdRate, curCtx.visitorCurrency);

  const [step, setStep] = useState<"amount" | "payment">("amount");
  const [selectedAmount, setSelectedAmount] = useState<number | null>(25);
  const [customAmount, setCustomAmount] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [bookingRef, setBookingRef] = useState<string | null>(null);

  // Only ever offered when there's an actual credit sitting in the signed-in
  // donor's wallet (a negative balance) — never a way to open up new "Pay
  // Later" debt the way a membership purchase can.
  const [walletCredit, setWalletCredit] = useState<number | null>(null);
  const [selectedGateway, setSelectedGateway] = useState<GatewayId>("razorpay");

  const amount = customAmount ? Number(customAmount) : selectedAmount ?? 0;
  const validAmount = amount > 0 && Number.isFinite(amount);

  useEffect(() => {
    // Re-fetched fresh every time the modal opens for a signed-in donor —
    // `hasWallet` below also requires `user` to be truthy, so there's no
    // need to eagerly clear this back to null for the closed/guest case.
    if (!open || !user) return;
    let cancelled = false;
    fetch("/api/v1/creator/membership")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled) return;
        const debt = Number(json?.data?.walletDebt ?? 0);
        setWalletCredit(debt < 0 ? Math.abs(debt) : 0);
      })
      .catch(() => {
        if (!cancelled) setWalletCredit(0);
      });
    return () => {
      cancelled = true;
    };
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    const loadCurrency = () => {
      fetch(`/api/v1/currency/context?currency=${encodeURIComponent(fest.currency ?? "USD")}`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => { if (json?.data) setCurCtx(json.data); })
        .catch(() => {});
    };
    loadCurrency();
    window.addEventListener(CURRENCY_CHANGED_EVENT, loadCurrency);
    return () => window.removeEventListener(CURRENCY_CHANGED_EVENT, loadCurrency);
  }, [open, fest.currency]);

  const hasWallet = !!user && isUsdFestival && (walletCredit ?? 0) > 0;
  const walletCovers = hasWallet && (walletCredit ?? 0) >= amount;

  if (!open) return null;

  const reset = () => {
    setStep("amount");
    setSelectedAmount(25);
    setCustomAmount("");
    setMessage("");
    setError("");
    setBookingRef(null);
    setSelectedGateway("razorpay");
  };

  const handleClose = () => {
    onClose();
    setTimeout(reset, 200);
  };

  const handleSelectPreset = (val: number) => {
    setSelectedAmount(val);
    setCustomAmount("");
  };

  const handleContinue = () => {
    if (!validAmount) return;
    setError("");
    setStep("payment");
  };

  const submitDonation = async (paid?: { paypalOrderId: string } | RazorpayApproval) => {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/v1/festivals/donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          festivalId: fest.id,
          amount,
          message: message || undefined,
          paidVia: paid ? ("paypalOrderId" in paid ? "paypal" : "razorpay") : selectedGateway,
          ...(paid && "paypalOrderId" in paid ? { paypalOrderId: paid.paypalOrderId } : {}),
          ...(paid && "razorpayPaymentId" in paid
            ? {
                razorpayOrderId: paid.razorpayOrderId,
                razorpayPaymentId: paid.razorpayPaymentId,
                razorpaySignature: paid.razorpaySignature,
                // Must match what createRazorpayDonationOrder sent, so the
                // server re-derives the exact same charged amount/currency.
                checkoutCurrency: curCtx.visitorCurrency,
              }
            : {}),
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setBookingRef(json.data.bookingRef);
      } else {
        setError(json.error?.message ?? t.errorGeneric);
      }
    } catch {
      setError(t.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const createPayPalDonationOrder = async () => {
    const res = await fetch("/api/v1/festivals/donate/paypal/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ festivalId: fest.id, amount }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start PayPal checkout.");
    return json.data.orderId as string;
  };

  const handlePayPalApprove = async (orderId: string) => {
    await submitDonation({ paypalOrderId: orderId });
  };

  const createRazorpayDonationOrder = async () => {
    const res = await fetch("/api/v1/festivals/donate/razorpay/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ festivalId: fest.id, amount, checkoutCurrency: curCtx.visitorCurrency }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start Razorpay checkout.");
    return json.data as { orderId: string; amount: number; currency: string; keyId: string };
  };

  const handleRazorpayApprove = async (approval: RazorpayApproval) => {
    await submitDonation(approval);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={handleClose} />

      <div className="relative w-full max-w-sm max-h-[88vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-[fadeSlide_0.25s_ease_forwards]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="min-w-0 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
              <IconCoffee />
            </div>
            <h2 className="text-base font-black text-slate-900 dark:text-white truncate">{t.donate}</h2>
          </div>
          <button
            onClick={handleClose}
            className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <IconX />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {bookingRef ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                <IconCheck />
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">{t.thankYou}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t.donationReceived.replace("{amount}", fmt(amount))}
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-mono">{t.reference} {bookingRef}</p>
              <button
                onClick={handleClose}
                className="mt-2 px-6 py-2.5 rounded-lg text-sm font-bold bg-amber-500 hover:bg-amber-600 text-slate-950"
              >
                {t.done}
              </button>
            </div>
          ) : step === "amount" ? (
            <div className="space-y-5">
              {/* Preset amounts */}
              <div className="grid grid-cols-3 gap-2.5">
                {PRESET_AMOUNTS.map((val) => {
                  const active = !customAmount && selectedAmount === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleSelectPreset(val)}
                      className={`py-2.5 rounded-lg border-2 text-sm font-black transition-all ${active
                        ? "border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                        : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-400/50"
                        }`}
                    >
                      {fmt(val)}
                    </button>
                  );
                })}
              </div>

              {/* Custom amount — entered in the festival's own currency
                  (fest.currency), since that's the unit actually charged; the
                  presets above and every other amount shown in this modal are
                  converted for display only. */}
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">{getCurrencySymbol(fest.currency)}</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Or enter a custom amount"
                  value={customAmount}
                  onChange={(e) => { setCustomAmount(e.target.value); setSelectedAmount(null); }}
                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-7 pr-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 transition-all"
                />
              </div>

              {/* Optional message */}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Message <span className="font-normal text-slate-400">(Optional)</span></label>
                <textarea
                  rows={2}
                  placeholder="Leave a message of support..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 transition-all resize-none"
                />
              </div>

              <p className="text-[11px] text-slate-400 text-center leading-snug">{t.allGoesToFestival}</p>
              {curCtx.converted && (
                <p className="text-[10px] text-slate-400 text-center leading-snug">
                  Amounts shown in {curCtx.visitorCurrency}, converted from {getCurrencySymbol(fest.currency)} (the festival&apos;s set currency). Entered as a custom amount, it&apos;s in the festival&apos;s currency.
                </p>
              )}

              {error && <p className="text-xs text-red-500 text-center">{error}</p>}
            </div>
          ) : (
            <div className="space-y-5">
              <button
                onClick={() => setStep("amount")}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white"
              >
                <IconArrowLeft /> Back
              </button>

              <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Donating to {fest.name}</span>
                <span className="text-lg font-black text-amber-600 dark:text-amber-400">{fmt(amount)}</span>
              </div>
              {curCtx.converted && (
                <p className="text-[10px] text-slate-400 text-center -mt-3 leading-snug">
                  Shown in {curCtx.visitorCurrency}, converted from {getCurrencySymbol(fest.currency)} (the festival&apos;s set currency).
                </p>
              )}

              <div className="space-y-2.5">
                {hasWallet && (
                  <button
                    type="button"
                    onClick={() => walletCovers && setSelectedGateway("wallet")}
                    disabled={!walletCovers}
                    className={`w-full text-left rounded-lg border transition-all duration-200 p-3.5 flex items-center gap-3 ${!walletCovers
                      ? "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/30 opacity-50 cursor-not-allowed"
                      : selectedGateway === "wallet"
                        ? "border-amber-500 bg-amber-500/5"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50"
                      }`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${selectedGateway === "wallet" && walletCovers ? "border-amber-500 bg-amber-500" : "border-slate-300 dark:border-slate-600"}`}>
                      {selectedGateway === "wallet" && walletCovers && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                    <div className="w-8 h-8 rounded-lg bg-[#1cac78]/10 text-[#1cac78] flex items-center justify-center shrink-0"><IconWallet /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Wallet Balance</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {walletCovers
                          ? `${fmtUsd(walletCredit ?? 0)} available`
                          : `Only ${fmtUsd(walletCredit ?? 0)} available — not enough for this amount`}
                      </p>
                    </div>
                  </button>
                )}

                {(["razorpay", "paypal"] as const).map((gw) => {
                  const info = GATEWAY_INFO[gw];
                  const isSelected = selectedGateway === gw;
                  return (
                    <button
                      key={gw}
                      type="button"
                      onClick={() => setSelectedGateway(gw)}
                      className={`w-full text-left rounded-lg border transition-all duration-200 p-3.5 flex items-center gap-3 ${isSelected
                        ? "border-amber-500 bg-amber-500/5"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50"
                        }`}
                    >
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${isSelected ? "border-amber-500 bg-amber-500" : "border-slate-300 dark:border-slate-600"}`}>
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <div className="w-24 shrink-0">{info.logo}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{info.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {info.tagline}
                          {gw === "paypal" && !isUsdFestival ? " — charged in USD" : ""}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {!user && (
                <p className="text-[11px] text-slate-400 text-center leading-snug">Donating as a guest — sign in first if you&apos;d like this donation linked to your account.</p>
              )}

              {error && <p className="text-xs text-red-500 text-center">{error}</p>}
            </div>
          )}
        </div>

        {/* Footer */}
        {!bookingRef && (
          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
            {step === "amount" ? (
              <button
                onClick={handleContinue}
                disabled={!validAmount}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Continue {validAmount ? `— ${fmt(amount)}` : ""}
              </button>
            ) : selectedGateway === "paypal" ? (
              <PayPalPayButton
                createOrder={createPayPalDonationOrder}
                onApprove={handlePayPalApprove}
                onError={(msg) => msg && setError(msg)}
                disabled={submitting}
              />
            ) : selectedGateway === "razorpay" ? (
              <RazorpayPayButton
                amountLabel={fmt(amount)}
                description="BoxOfficeZone festival donation"
                createOrder={createRazorpayDonationOrder}
                onApprove={handleRazorpayApprove}
                onError={(msg) => msg && setError(msg)}
                disabled={submitting}
              />
            ) : (
              <button
                onClick={() => submitDonation()}
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <><IconSpinner /> Processing...</>
                ) : (
                  <><IconCheckSmall /> Donate {fmt(amount)}</>
                )}
              </button>
            )}
            {step !== "amount" && (
              <div className="mt-3">
                <ExtraGatewayButtons
                  compact
                  flow="donation"
                  amountLabel={fmt(amount)}
                  returnPath={`/festivals/${fest.slug}`}
                  disabled={submitting || !validAmount}
                  onError={(msg) => setError(msg)}
                  payload={{
                    festivalId: fest.id,
                    amount,
                    message: message || undefined,
                    checkoutCurrency: curCtx.visitorCurrency,
                  }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
