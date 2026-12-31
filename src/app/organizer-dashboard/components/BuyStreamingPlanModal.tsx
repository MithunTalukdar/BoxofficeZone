"use client";

import { useEffect, useState } from "react";
import { formatStorage, estimatedEventCapacity, type StreamingPlanId, type StreamingPlanRecord } from "./orgStreamingPlanShared";
import { useStreamingPlanPricing } from "./useStreamingPlanPricing";
import PayPalPayButton from "@/components/PayPalPayButton";
import RazorpayPayButton, { type RazorpayApproval } from "@/components/RazorpayPayButton";
import ExtraGatewayButtons from "@/components/payments/ExtraGatewayButtons";

function IconX() {
  return (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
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

// Same three options, wording and marks as every other paid feature in the app
// (see InviteCreditCheckoutPanel / OrgUpgradeCheckoutPanel) — the wallet is a
// "Pay Later" ledger, not a prepaid balance, and the other two collect the
// money for real through the gateway.
const GATEWAYS = [
  {
    id: "wallet" as const,
    name: "Pay Later with Wallet Balance",
    tagline: "Nothing due now — the plan cost is added to your wallet as an outstanding balance",
    badge: "DEFAULT",
    badgeColor: "bg-[#1cac78]/15 text-[#1cac78] border border-[#1cac78]/30",
    logo: <span className="text-[#1cac78]"><IconWallet /></span>,
  },
  {
    id: "razorpay" as const,
    name: "Razorpay",
    tagline: "UPI, Cards, Net Banking, Wallets, EMI",
    badge: "RECOMMENDED",
    badgeColor: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-400/30",
    logo: (
      <svg viewBox="0 0 120 32" className="h-6 w-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="4" width="24" height="24" rx="4" fill="#2E6EE1" />
        <path d="M6 22L12 10L18 22" stroke="white" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M8 18H16" stroke="white" strokeWidth="2" />
        <text x="30" y="22" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="14" fill="currentColor" className="fill-slate-800 dark:fill-white">Razorpay</text>
      </svg>
    ),
  },
  {
    id: "paypal" as const,
    name: "PayPal",
    tagline: "PayPal balance, Credit & Debit Cards, Bank Transfer",
    badge: "",
    badgeColor: "",
    logo: (
      <svg viewBox="0 0 120 32" className="h-6 w-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
        <text x="0" y="22" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="14" fill="#003087">Pay</text>
        <text x="28" y="22" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="14" fill="#009cde">Pal</text>
      </svg>
    ),
  },
];

type GatewayId = typeof GATEWAYS[number]["id"];

export default function BuyStreamingPlanModal({
  open,
  onClose,
  onPurchased,
  activePlanId,
}: {
  open: boolean;
  onClose: () => void;
  onPurchased: (record: StreamingPlanRecord) => void;
  activePlanId: StreamingPlanId | null;
}) {
  const STREAMING_PLANS = useStreamingPlanPricing();
  const [step, setStep] = useState<"plans" | "checkout">("plans");
  const [checkoutPlanId, setCheckoutPlanId] = useState<StreamingPlanId | null>(null);
  const [selectedGateway, setSelectedGateway] = useState<GatewayId>("wallet");
  // What the organizer currently owes on the wallet ledger (0 when clear).
  // organizerWalletDebt is a debt, not a spendable balance — Pay Later adds to
  // it and incoming revenue settles it (src/lib/server/organizer-wallet.ts).
  const [existingOutstanding, setExistingOutstanding] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [purchasedId, setPurchasedId] = useState<StreamingPlanId | null>(null);
  const [paidVia, setPaidVia] = useState<GatewayId>("wallet");
  const [payError, setPayError] = useState("");

  useEffect(() => {
    if (!open) return;
    fetch("/api/v1/organizer/membership")
      .then((res) => res.json())
      .then((json) => {
        const owed = Math.max(0, Number(json?.data?.walletDebt) || 0);
        setExistingOutstanding(owed);
        // Pay Later is refused server-side while anything is outstanding, so
        // don't leave the checkout sitting on an option that can't go through.
        if (owed > 0) setSelectedGateway("razorpay");
      })
      .catch(() => {});
  }, [open, step]);

  if (!open) return null;

  const handleClose = () => {
    onClose();
    setTimeout(() => { setStep("plans"); setCheckoutPlanId(null); setPurchasedId(null); }, 200);
  };

  const openCheckout = (planId: StreamingPlanId) => {
    setCheckoutPlanId(planId);
    setSelectedGateway(existingOutstanding > 0 ? "razorpay" : "wallet");
    setPayError("");
    setStep("checkout");
  };

  const checkoutPlan = checkoutPlanId ? STREAMING_PLANS[checkoutPlanId] : null;
  const isWalletPayLater = selectedGateway === "wallet";
  // A real payment also clears whatever is already outstanding, matching the
  // rest of the app's checkouts.
  const nowPayable = checkoutPlan
    ? isWalletPayLater
      ? 0
      : Math.round((checkoutPlan.price + existingOutstanding) * 100) / 100
    : 0;

  // The one place the purchase is actually recorded. For Razorpay/PayPal it
  // runs only after the gateway has approved, and the server re-verifies the
  // capture/signature against its own price before granting the plan.
  const finalizePurchase = async (paid?: { paypalOrderId: string } | RazorpayApproval) => {
    if (!checkoutPlanId) return;
    const via: GatewayId = paid ? ("paypalOrderId" in paid ? "paypal" : "razorpay") : selectedGateway;
    try {
      const res = await fetch("/api/v1/organizer/streaming-plan/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: checkoutPlanId,
          paidVia: via,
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
        setPayError(json?.error?.message ?? "Couldn't complete your purchase. Please try again.");
        setProcessing(false);
        return;
      }
      setProcessing(false);
      setPaidVia(via);
      setPurchasedId(checkoutPlanId);
      if (via === "wallet" && checkoutPlan) {
        setExistingOutstanding((prev) => Math.round((prev + checkoutPlan.price) * 100) / 100);
      } else {
        setExistingOutstanding(0);
      }
      onPurchased(json.data as StreamingPlanRecord);
    } catch {
      setPayError("Couldn't reach the server. Check your connection and try again.");
      setProcessing(false);
    }
  };

  const createPayPalPlanOrder = async () => {
    if (!checkoutPlanId) throw new Error("Choose a plan first.");
    const res = await fetch("/api/v1/organizer/streaming-plan/paypal/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: checkoutPlanId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start PayPal checkout.");
    return json.data.orderId as string;
  };

  const createRazorpayPlanOrder = async () => {
    if (!checkoutPlanId) throw new Error("Choose a plan first.");
    const res = await fetch("/api/v1/organizer/streaming-plan/razorpay/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: checkoutPlanId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start Razorpay checkout.");
    return json.data as { orderId: string; amount: number; currency: string; keyId: string };
  };

  const handlePayPalApprove = async (orderId: string) => {
    setProcessing(true);
    setPayError("");
    await finalizePurchase({ paypalOrderId: orderId });
  };

  const handleRazorpayApprove = async (approval: RazorpayApproval) => {
    setProcessing(true);
    setPayError("");
    await finalizePurchase(approval);
  };

  const handleWalletConfirm = async () => {
    setProcessing(true);
    setPayError("");
    await finalizePurchase();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={handleClose} />

      <div className="relative w-full max-w-2xl max-h-[88vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-[fadeSlide_0.25s_ease_forwards]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Built-in Player</p>
            <h2 className="text-base font-black text-slate-900 dark:text-white truncate">
              {step === "plans" ? "Choose a Streaming Plan" : purchasedId ? "Purchase Complete" : `Checkout — ${checkoutPlan?.name} Plan`}
            </h2>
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
          {step === "plans" && (
            <>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
                Host your screenings directly on BoxOfficeZone. Pick the plan that fits how much storage your festival&apos;s films need.
              </p>

              <div className="space-y-3">
                {Object.values(STREAMING_PLANS).map((plan) => {
                  const isActive = activePlanId === plan.id;
                  return (
                    <div
                      key={plan.id}
                      className={`flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 rounded-xl border-2 transition-all ${isActive ? "border-[#1cac78] bg-[#1cac78]/5" : "border-slate-200 dark:border-slate-700"
                        }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-black text-slate-900 dark:text-white">{plan.name}</p>
                          {isActive && (
                            <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-[#1cac78]/15 text-[#1cac78]">ACTIVE</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{plan.features}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{formatStorage(plan.storageGB)} of streaming storage</p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">~{estimatedEventCapacity(plan.storageGB)} Projects on average</p>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <p className="text-lg font-black text-slate-900 dark:text-white">${plan.price}</p>
                        <button
                          type="button"
                          onClick={() => openCheckout(plan.id)}
                          disabled={isActive}
                          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all disabled:cursor-not-allowed flex items-center gap-1.5 ${isActive
                            ? "bg-[#1cac78]/10 text-[#1cac78]"
                            : "btn-red text-white disabled:opacity-70"
                            }`}
                        >
                          {isActive ? (<><IconCheck /> Active</>) : "Purchase"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {step === "checkout" && checkoutPlan && !purchasedId && (
            <div className="space-y-5">
              <button onClick={() => setStep("plans")} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white">
                <IconArrowLeft /> Back to plans
              </button>

              {/* Order summary */}
              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40">
                <div>
                  <p className="text-sm font-black text-slate-900 dark:text-white">{checkoutPlan.name} Plan</p>
                  <p className="text-xs text-slate-400 mt-0.5">{formatStorage(checkoutPlan.storageGB)} of streaming storage</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">~{estimatedEventCapacity(checkoutPlan.storageGB)} Projects on average</p>
                </div>
                <p className="text-lg font-black text-slate-900 dark:text-white">${checkoutPlan.price}</p>
              </div>

              {/* Payment method */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-3">Payment Method</h3>
                <div className="space-y-3">
                  {GATEWAYS.map((gw) => {
                    const isSelected = selectedGateway === gw.id;
                    // Pay Later is refused by the API while anything is still
                    // owed, so it's offered only from a clear wallet.
                    const isDisabled = gw.id === "wallet" && existingOutstanding > 0;
                    return (
                      <button
                        key={gw.id}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => !isDisabled && setSelectedGateway(gw.id)}
                        className={`w-full text-left rounded-lg border transition-all duration-200 p-4 flex items-center gap-4 disabled:opacity-50 disabled:cursor-not-allowed ${isSelected ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50"
                          }`}
                      >
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${isSelected ? "border-primary bg-primary" : "border-slate-300 dark:border-slate-600"}`}>
                          {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </div>
                        <div className="w-16 flex items-center justify-center shrink-0">{gw.logo}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{gw.name}</p>
                            {gw.badge && (
                              <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full tracking-wider ${gw.badgeColor}`}>{gw.badge}</span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{gw.tagline}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {existingOutstanding > 0 && (
                  <div className="mt-3 flex items-start gap-2 text-xs text-red-600 dark:text-red-400 bg-red-500/5 border border-red-500/20 rounded-lg px-3.5 py-3">
                    <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <span>You have an outstanding wallet balance of ${existingOutstanding.toFixed(2)}. It&apos;s added to this payment, and Pay Later stays unavailable until it&apos;s cleared.</span>
                  </div>
                )}

                {isWalletPayLater && existingOutstanding === 0 && (
                  <div className="mt-3 flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-500/5 border border-amber-500/20 rounded-lg px-3.5 py-3">
                    <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <span>Nothing is charged today. ${checkoutPlan.price.toFixed(2)} is added to your wallet as an outstanding balance, settled automatically from your incoming ticket and submission revenue.</span>
                  </div>
                )}
              </div>

              {/* Amount due */}
              <div className="flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Now Payable</p>
                  {!isWalletPayLater && existingOutstanding > 0 && (
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      ${checkoutPlan.price.toFixed(2)} plan + ${existingOutstanding.toFixed(2)} outstanding
                    </p>
                  )}
                </div>
                <p className="text-lg font-black text-slate-900 dark:text-white">${nowPayable.toFixed(2)}</p>
              </div>

              {payError && <p className="text-xs text-red-500 text-center">{payError}</p>}

              {selectedGateway === "paypal" ? (
                <PayPalPayButton
                  createOrder={createPayPalPlanOrder}
                  onApprove={handlePayPalApprove}
                  onError={(msg) => msg && setPayError(msg)}
                  disabled={processing}
                />
              ) : selectedGateway === "razorpay" ? (
                <RazorpayPayButton
                  amountLabel={`$${nowPayable.toFixed(2)}`}
                  description={`BoxOfficeZone ${checkoutPlan.name} streaming plan`}
                  createOrder={createRazorpayPlanOrder}
                  onApprove={handleRazorpayApprove}
                  onError={(msg) => msg && setPayError(msg)}
                  disabled={processing}
                />
              ) : (
                <button
                  onClick={handleWalletConfirm}
                  disabled={processing}
                  className="w-full py-3 rounded-xl text-sm font-black text-white bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {processing ? (<><IconSpinner /> Processing…</>) : "Confirm — Now Payable $0.00"}
                </button>
              )}
              <ExtraGatewayButtons
                flow="streaming_plan"
                amountLabel={`$${checkoutPlan.price.toFixed(2)}`}
                returnPath="/organizer-dashboard?section=manage-festivals"
                disabled={processing}
                onError={(msg) => setPayError(msg)}
                payload={{ planId: checkoutPlanId }}
              />
            </div>
          )}

          {step === "checkout" && checkoutPlan && purchasedId && (
            <div className="max-w-md mx-auto text-center space-y-4 py-6">
              <div className="w-14 h-14 rounded-full bg-[#1cac78]/10 flex items-center justify-center mx-auto">
                <IconCheck />
              </div>
              <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">You&apos;re on the {checkoutPlan.name} Plan!</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {formatStorage(checkoutPlan.storageGB)} of streaming storage is now active for your festival.
                {paidVia === "wallet" && " The cost was added to your wallet as an outstanding balance."}
              </p>
              <button onClick={handleClose} className="btn-red text-sm px-6 py-2.5">Done</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
