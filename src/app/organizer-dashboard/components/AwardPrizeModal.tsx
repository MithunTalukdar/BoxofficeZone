"use client";

import { useEffect, useState } from "react";
import PayPalPayButton from "@/components/PayPalPayButton";
import RazorpayPayButton, { type RazorpayApproval } from "@/components/RazorpayPayButton";
import ExtraGatewayButtons from "@/components/payments/ExtraGatewayButtons";
import { formatMoney, getCurrencySymbol, parseCurrencyCode } from "@/lib/currency";

type Step = "amount" | "payment";

export default function AwardPrizeModal({
  submissionId,
  creatorName,
  currency,
  newStatus,
  onClose,
  onSkip,
  onAwarded,
}: {
  submissionId: string;
  creatorName: string;
  // The festival's own currency — the prize is charged/credited in this,
  // never assumed to be USD (see src/lib/currency.ts).
  currency?: string | null;
  newStatus: string;
  onClose: () => void;
  onSkip: () => void;
  onAwarded: (patch: { prizeAmount: number; prizeCurrency: string; prizeCreditedAt: string }) => void;
}) {
  const [step, setStep] = useState<Step>("amount");
  const [amountInput, setAmountInput] = useState("");
  const [walletCredit, setWalletCredit] = useState(0);
  const [selectedGateway, setSelectedGateway] = useState<"razorpay" | "paypal">("razorpay");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const cur = parseCurrencyCode(currency);
  // The organizer's wallet credit is a USD balance (see WithdrawPanel /
  // OrgOnDemandPayoutModal comments) — same as DonationModal's
  // isUsdFestival gate, it's only offered/applied when the prize itself is
  // priced in USD too, so a credit never gets subtracted from a
  // differently-denominated amount as if they were the same unit.
  const walletUsable = cur === "USD";

  useEffect(() => {
    if (!walletUsable) return;
    fetch("/api/v1/organizer/membership")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const debt = Number(json?.data?.walletDebt ?? 0);
        setWalletCredit(debt < 0 ? Math.abs(debt) : 0);
      })
      .catch(() => setWalletCredit(0));
  }, [walletUsable]);

  const amount = Number(amountInput) || 0;
  const walletApplied = walletUsable ? Math.round(Math.min(walletCredit, amount) * 100) / 100 : 0;
  const remaining = Math.round((amount - walletApplied) * 100) / 100;
  const fullyCoveredByWallet = remaining <= 0.001;

  const handleContinue = () => {
    if (!(amount > 0)) {
      setError("Enter an amount greater than zero.");
      return;
    }
    setError("");
    setStep("payment");
  };

  const finalize = async (paid?: { paypalOrderId: string } | RazorpayApproval) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/v1/organizer/submissions/${submissionId}/award-prize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          selectionStatus: newStatus,
          paidVia: paid ? ("paypalOrderId" in paid ? "paypal" : "razorpay") : "wallet",
          ...(paid && "paypalOrderId" in paid ? { paypalOrderId: paid.paypalOrderId } : {}),
          ...(paid && "razorpayPaymentId" in paid
            ? {
                razorpayOrderId: paid.razorpayOrderId,
                razorpayPaymentId: paid.razorpayPaymentId,
                razorpaySignature: paid.razorpaySignature,
              }
            : {}),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message ?? "Couldn't award the prize. Please try again.");
        setBusy(false);
        return;
      }
      onAwarded({
        prizeAmount: json.data.prizeAmount,
        prizeCurrency: json.data.prizeCurrency,
        prizeCreditedAt: json.data.prizeAwardedAt,
      });
    } catch {
      setError("Couldn't award the prize. Please try again.");
      setBusy(false);
    }
  };

  const createRazorpayPrizeOrder = async () => {
    const res = await fetch(`/api/v1/organizer/submissions/${submissionId}/award-prize/razorpay/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start Razorpay checkout.");
    return json.data as { orderId: string; amount: number; currency: string; keyId: string };
  };

  const createPayPalPrizeOrder = async () => {
    const res = await fetch(`/api/v1/organizer/submissions/${submissionId}/award-prize/paypal/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start PayPal checkout.");
    return json.data.orderId as string;
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => !busy && onClose()} />
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        {step === "amount" ? (
          <>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">Award Prize Money?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                You&apos;re marking this submission as <span className="font-bold">{newStatus}</span>. Optionally, pay {creatorName} real prize money — it&apos;ll be credited straight to their wallet.
              </p>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400 block mb-1.5">Prize Amount (optional)</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">{getCurrencySymbol(cur)}</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  autoFocus
                  value={amountInput}
                  onChange={(e) => { setAmountInput(e.target.value); setError(""); }}
                  placeholder="0.00"
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20"
                />
              </div>
            </div>
            {error && <p className="text-xs text-red-500 font-semibold">{error}</p>}
            <div className="flex gap-3 pt-1">
              <button
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={onSkip}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
              >
                Just Set Status
              </button>
              <button
                onClick={handleContinue}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold transition-all"
              >
                Continue
              </button>
            </div>
          </>
        ) : (
          <>
            <div>
              <button
                onClick={() => setStep("amount")}
                disabled={busy}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white mb-2 disabled:opacity-50"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg> Back
              </button>
              <h3 className="text-base font-black text-slate-900 dark:text-white">Pay {formatMoney(amount, cur)} Prize</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Credited to {creatorName}&apos;s wallet once payment is confirmed.</p>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              {walletUsable && (
                <div className={`px-3.5 py-3 flex items-center gap-3 ${walletApplied > 0 ? "bg-[#1cac78]/5" : "opacity-60"}`}>
                  <div className="w-8 h-8 rounded-lg bg-[#1cac78]/10 text-[#1cac78] flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h6m-9 4h9a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Wallet Balance</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {walletCredit > 0
                        ? (walletApplied > 0 ? `${formatMoney(walletApplied, cur)} of ${formatMoney(walletCredit, cur)} applied` : `${formatMoney(walletCredit, cur)} available`)
                        : "No wallet balance available"}
                    </p>
                  </div>
                  {walletApplied > 0 && (
                    <svg className="w-4 h-4 text-[#1cac78] shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  )}
                </div>
              )}

              {!fullyCoveredByWallet && (
                <div className="p-3.5 space-y-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Pay Remaining {formatMoney(remaining, cur)} With</p>
                  {(["razorpay", "paypal"] as const).map((gw) => (
                    <button
                      key={gw}
                      type="button"
                      onClick={() => setSelectedGateway(gw)}
                      className={`w-full text-left rounded-lg border-2 px-3 py-2.5 flex items-center gap-3 transition-all ${selectedGateway === gw ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700 hover:border-primary/40"}`}
                    >
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${selectedGateway === gw ? "border-primary bg-primary" : "border-slate-300 dark:border-slate-600"}`}>
                        {selectedGateway === gw && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-200 capitalize">{gw}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {error && <p className="text-xs text-red-500 font-semibold">{error}</p>}

            {fullyCoveredByWallet ? (
              <button
                onClick={() => finalize()}
                disabled={busy}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-black transition-all disabled:opacity-60"
              >
                {busy ? "Awarding…" : `Confirm — Pay ${formatMoney(0, cur)} (Wallet)`}
              </button>
            ) : selectedGateway === "paypal" ? (
              <PayPalPayButton
                createOrder={createPayPalPrizeOrder}
                onApprove={(orderId) => finalize({ paypalOrderId: orderId })}
                onError={(msg) => msg && setError(msg)}
                disabled={busy}
              />
            ) : (
              <RazorpayPayButton
                amountLabel={formatMoney(remaining, cur)}
                description="BoxOfficeZone festival prize award"
                createOrder={createRazorpayPrizeOrder}
                onApprove={(approval) => finalize(approval)}
                onError={(msg) => msg && setError(msg)}
                disabled={busy}
              />
            )}
            {!fullyCoveredByWallet && (
              <ExtraGatewayButtons
                compact
                flow="award_prize"
                amountLabel={formatMoney(remaining, cur)}
                returnPath="/organizer-dashboard?section=submissions"
                disabled={busy}
                onError={(msg) => setError(msg)}
                payload={{
                  submissionId,
                  amount,
                  selectionStatus: newStatus,
                }}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
