"use client";

import { useEffect, useMemo, useState } from "react";
import { buildOrgPlans, useOrganizerPlanPricing, type OrgPlanId, type OrgBilling } from "./OrgUpgradePanel";
import PayPalPayButton from "@/components/PayPalPayButton";
import RazorpayPayButton, { type RazorpayApproval } from "@/components/RazorpayPayButton";
import ExtraGatewayButtons from "@/components/payments/ExtraGatewayButtons";
import { formatMoney } from "@/lib/currency";
import { useVisitorCurrency } from "@/lib/useVisitorCurrency";

const GATEWAYS = [
  {
    id: "wallet" as const,
    name: "Pay Later with Wallet Balance",
    tagline: "Nothing due now — the plan cost is added to your wallet as an outstanding balance",
    badge: "DEFAULT",
    badgeColor: "bg-[#1cac78]/15 text-[#1cac78] border border-[#1cac78]/30",
    logo: (
      <svg className="w-7 h-7 text-[#1cac78]" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h6m-9 4h9a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
      </svg>
    ),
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

function IconCheck() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0 text-[#1cac78]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

function IconLock() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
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

function IconTag() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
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

export default function OrgUpgradeCheckoutPanel({
  planId = "premium",
  initialBilling = "annual",
  initialCoupon,
  onBack,
  onComplete,
}: {
  planId?: OrgPlanId;
  initialBilling?: OrgBilling;
  initialCoupon?: string;
  onBack: () => void;
  onComplete: () => void;
}) {
  const pricing = useOrganizerPlanPricing();
  const ORG_PLANS = useMemo(() => buildOrgPlans(pricing), [pricing]);
  const plan = ORG_PLANS[planId];
  // Plan prices (and the wallet debt ledger) are USD — `rate` converts
  // everything shown/charged here into the buyer's own detected region
  // currency (see useVisitorCurrency, and purchaseMembership server-side).
  const [billing, setBilling] = useState<OrgBilling>(initialBilling);
  const [selectedGateway, setSelectedGateway] = useState<GatewayId>("wallet");
  // Razorpay -> the buyer's region currency; PayPal and Pay Later -> USD (see src/lib/payment-currency.ts).
  const { currency, rate } = useVisitorCurrency(selectedGateway);
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [existingOutstanding, setExistingOutstanding] = useState(0);
  const [payError, setPayError] = useState("");
  const [invoiceId, setInvoiceId] = useState<string | null>(null);

  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  // Every admin-created coupon (see Membership Coupons in admin) this
  // account currently qualifies for — general ones and any assigned
  // specifically to this organizer. Not shown at all if none are available.
  const [availableCoupons, setAvailableCoupons] = useState<{ code: string; discountPercent: number }[]>([]);

  useEffect(() => {
    fetch("/api/v1/organizer/membership")
      .then((res) => res.json())
      .then((json) => {
        // walletDebt is a signed ledger: positive means the account actually
        // owes money, negative/zero means there's wallet credit or nothing
        // owed — only a positive balance counts as "outstanding" here, so an
        // existing credit is used automatically instead of being flagged.
        const owed = Math.max(0, Number(json?.data?.walletDebt) || 0);
        setExistingOutstanding(owed);
        // Can't pile up more wallet debt while an old balance is still owed —
        // fall back to a real payment method so this purchase also clears it.
        if (owed > 0) setSelectedGateway("razorpay");
      })
      .catch(() => {});

    fetch("/api/v1/organizer/membership/available-coupon")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setAvailableCoupons(Array.isArray(json?.data) ? json.data : []))
      .catch(() => {});
  }, []);

  // A coupon carried over from the Upgrade panel's promo toast still has to
  // be validated server-side — it's just a starting point, not a shortcut.
  useEffect(() => {
    if (!initialCoupon) return;
    fetch("/api/v1/organizer/membership/validate-coupon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: initialCoupon }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.data) setAppliedCoupon({ code: json.data.code, discount: json.data.discountPercent });
      })
      .catch(() => {});
  }, [initialCoupon]);

  const monthlyRate = Math.round(plan.price[billing] * rate * 100) / 100;
  const cycleMonths = billing === "annual" ? 12 : 1;
  const cycleSubtotal = Math.round(monthlyRate * cycleMonths * 100) / 100;
  const discount = appliedCoupon ? Math.round((cycleSubtotal * appliedCoupon.discount) / 100 * 100) / 100 : 0;
  const total = Math.round((cycleSubtotal - discount) * 100) / 100;
  const isWalletPayLater = selectedGateway === "wallet";
  // existingOutstanding is the USD wallet debt ledger — converted at the
  // same rate so it combines sensibly with `total` for display; the actual
  // charge purchaseMembership() verifies is `total` alone (see its own
  // currency conversion), independent of this client-side figure.
  const existingOutstandingDisplay = Math.round(existingOutstanding * rate * 100) / 100;
  const nowPayable = isWalletPayLater ? 0 : Math.round((total + existingOutstandingDisplay) * 100) / 100;

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setCouponError("");
    setApplyingCoupon(true);
    try {
      const res = await fetch("/api/v1/organizer/membership/validate-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        setAppliedCoupon({ code: json.data.code, discount: json.data.discountPercent });
        setCouponInput("");
      } else {
        setCouponError(json?.error?.message ?? "Invalid coupon code. Please check and try again.");
      }
    } catch {
      setCouponError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError("");
  };

  const finalizePurchase = async (paid?: { paypalOrderId: string } | RazorpayApproval) => {
    try {
      const res = await fetch("/api/v1/organizer/membership/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          billing,
          paidVia: paid ? ("paypalOrderId" in paid ? "paypal" : "razorpay") : selectedGateway,
          couponCode: appliedCoupon?.code,
          currency,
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
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setPayError(json?.error?.message ?? "Couldn't complete your upgrade. Please try again.");
        setProcessing(false);
        return;
      }
      const json = await res.json().catch(() => null);
      setInvoiceId(json?.data?.id ?? null);
    } catch {
      setPayError("Couldn't reach the server. Check your connection and try again.");
      setProcessing(false);
      return;
    }
    setProcessing(false);
    setSuccess(true);
  };

  const createPayPalMembershipOrder = async () => {
    const res = await fetch("/api/v1/organizer/membership/paypal/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId, billing, couponCode: appliedCoupon?.code, currency }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start PayPal checkout.");
    return json.data.orderId as string;
  };

  const handlePayPalApprove = async (orderId: string) => {
    setProcessing(true);
    setPayError("");
    await finalizePurchase({ paypalOrderId: orderId });
  };

  const createRazorpayMembershipOrder = async () => {
    const res = await fetch("/api/v1/organizer/membership/razorpay/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId, billing, couponCode: appliedCoupon?.code, currency }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start Razorpay checkout.");
    return json.data as { orderId: string; amount: number; currency: string; keyId: string };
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

  if (success) {
    return (
      <div className="max-w-lg mx-auto text-center space-y-4 py-10">
        <div className="w-14 h-14 rounded-full bg-[#1cac78]/10 flex items-center justify-center mx-auto">
          <svg className="w-7 h-7 text-[#1cac78]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Welcome to {plan.name}!</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Your organizer account has been upgraded. Enjoy every benefit BoxOfficeZone offers. A copy of your invoice has been emailed to you.</p>
        <div className="flex items-center justify-center gap-3 pt-2">
          {invoiceId && (
            <a
              href={`/api/v1/organizer/membership/invoice/${invoiceId}`}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-sm font-bold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.25" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14" /></svg>
              Download Invoice
            </a>
          )}
          <button onClick={onComplete} className="btn-red text-sm px-6 py-2.5">Go to Dashboard</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white mb-3">
          <IconArrowLeft /> Back
        </button>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Checkout — {plan.name} Plan</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Complete your purchase to unlock every {plan.name} organizer benefit.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Coupon + Payment */}
        <div className="lg:col-span-2 space-y-6">
          {/* Billing Toggle */}
          <div className="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl px-5 py-4">
            <span className={`text-sm font-semibold ${billing === "monthly" ? "text-slate-800 dark:text-white" : "text-slate-400"}`}>Monthly</span>
            <button
              onClick={() => setBilling(b => b === "monthly" ? "annual" : "monthly")}
              className={`relative inline-flex h-6 w-11 cursor-pointer rounded-full border-2 border-transparent transition-colors ${billing === "annual" ? "bg-primary" : "bg-slate-200 dark:bg-slate-700"}`}
            >
              <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ${billing === "annual" ? "translate-x-5" : "translate-x-0"}`} />
            </button>
            <span className={`text-sm font-semibold ${billing === "annual" ? "text-slate-800 dark:text-white" : "text-slate-400"}`}>
              Annual <span className="text-xs font-black text-green-600 ml-1">Save 25%</span>
            </span>
          </div>

          {/* Coupon Code */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                <IconTag /> Coupon Code
              </h3>
            </div>
            <div className="px-5 py-4 space-y-3">
              {appliedCoupon ? (
                <div className="flex items-center justify-between px-4 py-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                  <div>
                    <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <IconCheck /> {appliedCoupon.code}
                    </p>
                    <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">
                      {appliedCoupon.discount}% discount applied — saving {formatMoney(discount, currency)}
                    </p>
                  </div>
                  <button
                    onClick={handleRemoveCoupon}
                    className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline ml-4 shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter coupon code"
                      value={couponInput}
                      onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); setCouponError(""); }}
                      onKeyDown={(e) => e.key === "Enter" && handleApplyCoupon()}
                      className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 text-sm font-mono uppercase tracking-widest focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                    />
                    <button
                      onClick={() => handleApplyCoupon()}
                      disabled={applyingCoupon}
                      className="px-5 py-2.5 rounded-lg text-sm font-bold btn-red text-white shrink-0 disabled:opacity-60"
                    >
                      {applyingCoupon ? "Checking…" : "Enter"}
                    </button>
                  </div>
                  {couponError && <p className="text-xs text-red-500">{couponError}</p>}
                  {availableCoupons.length > 0 && (
                    <div className="pt-2 space-y-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                        Available Coupon{availableCoupons.length > 1 ? "s" : ""}
                      </p>
                      <div className="space-y-2">
                        {availableCoupons.map((c) => (
                          <div key={c.code} className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                            <div className="flex-1 flex items-center justify-between gap-2 px-3 py-1.5 rounded-md border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                              <span className="text-sm font-mono font-black tracking-widest text-slate-800 dark:text-white">{c.code}</span>
                              <span className="text-[11px] font-bold text-accent shrink-0">{c.discountPercent}% off</span>
                            </div>
                            <button
                              type="button"
                              disabled={applyingCoupon}
                              onClick={() => handleApplyCoupon(c.code)}
                              className="shrink-0 px-4 py-2 rounded-md text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
                            >
                              {applyingCoupon ? "Checking…" : "Apply"}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Payment Method</h3>
            </div>
            {existingOutstanding > 0 && (
              <div className="mx-4 mt-4 flex items-start gap-2 text-xs text-red-600 dark:text-red-400 bg-red-500/5 border border-red-500/20 rounded-lg px-3.5 py-3">
                <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <span>You have {formatMoney(existingOutstandingDisplay, currency)} outstanding from a previous membership. It&apos;s included in today&apos;s payment — Pay Later with Wallet Balance is unavailable until it&apos;s cleared.</span>
              </div>
            )}
            <div className="p-4 space-y-3">
              {GATEWAYS.map((gw) => {
                const isSelected = selectedGateway === gw.id;
                const isDisabled = gw.id === "wallet" && existingOutstanding > 0;
                return (
                  <button
                    key={gw.id}
                    onClick={() => !isDisabled && setSelectedGateway(gw.id)}
                    disabled={isDisabled}
                    className={`w-full text-left rounded-lg border transition-all duration-200 p-4 flex items-center gap-4 ${isDisabled
                      ? "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/30 opacity-50 cursor-not-allowed"
                      : isSelected
                        ? "border-primary bg-primary/5"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50"
                      }`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${isSelected ? "border-primary bg-primary" : "border-slate-300 dark:border-slate-600"}`}>
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                    <div className="w-28 shrink-0">{gw.logo}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{gw.name}</span>
                        {gw.badge && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${gw.badgeColor}`}>{gw.badge}</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{gw.tagline}</p>
                    </div>
                  </button>
                );
              })}
            </div>
            {isWalletPayLater ? (
              <div className="px-5 pb-4 flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400">
                <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <span>Nothing is charged today. The plan cost is added to your wallet as an outstanding balance — you&apos;ll need to clear it before your next renewal to keep this plan active.</span>
              </div>
            ) : (
              <div className="px-5 pb-4 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-600">
                <IconLock />
                <span>256-bit SSL encrypted. You will be securely redirected to {GATEWAYS.find(g => g.id === selectedGateway)?.name} to complete payment.</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Order Summary (sticky) */}
        <div className="lg:sticky lg:top-24 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Order Summary</h3>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-black text-slate-800 dark:text-white">{plan.name} Plan</p>
                  <p className="text-xs text-slate-400">{billing === "annual" ? "Billed annually" : "Billed monthly"}</p>
                </div>
                <p className="text-lg font-black text-slate-900 dark:text-white">{formatMoney(monthlyRate, currency)}<span className="text-xs font-semibold text-slate-400">/mo</span></p>
              </div>
              <ul className="space-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                {plan.features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <IconCheck /> {f}
                  </li>
                ))}
              </ul>
              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="flex items-center gap-1.5"><IconTag /> Coupon ({appliedCoupon.code})</span>
                  <span>-{formatMoney(discount, currency)}</span>
                </div>
              )}
              <div className="flex items-center justify-between font-semibold text-sm text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-3">
                <span>Total {billing === "annual" ? "(year)" : "(month)"}</span>
                <span>{formatMoney(total, currency)}{billing === "annual" ? "/yr" : "/mo"}</span>
              </div>
              {existingOutstanding > 0 && !isWalletPayLater && (
                <div className="flex items-center justify-between text-xs font-semibold text-red-500">
                  <span>Previous Outstanding Balance</span>
                  <span>+{formatMoney(existingOutstandingDisplay, currency)}</span>
                </div>
              )}
              <div className="flex items-center justify-between font-black text-base text-slate-900 dark:text-white">
                <span>Now Payable</span>
                <span className={isWalletPayLater ? "text-[#1cac78]" : ""}>{formatMoney(nowPayable, currency)}</span>
              </div>
              {isWalletPayLater && (
                <p className="text-[11px] text-slate-400 leading-snug">
                  {formatMoney(total, currency)} added to your wallet as an outstanding balance. Clear it before renewal to keep this plan active.
                </p>
              )}
            </div>
          </div>

          {payError && <p className="text-xs text-red-500 text-center">{payError}</p>}

          {selectedGateway === "paypal" ? (
            <PayPalPayButton
              createOrder={createPayPalMembershipOrder}
              onApprove={handlePayPalApprove}
              onError={(msg) => msg && setPayError(msg)}
              disabled={processing}
            />
          ) : selectedGateway === "razorpay" ? (
            <RazorpayPayButton
              amountLabel={formatMoney(nowPayable, currency)}
              description={`BoxOfficeZone organizer membership — ${plan.name}`}
              createOrder={createRazorpayMembershipOrder}
              onApprove={handleRazorpayApprove}
              onError={(msg) => msg && setPayError(msg)}
              disabled={processing}
            />
          ) : (
            <button
              onClick={handleWalletConfirm}
              disabled={processing}
              className="w-full py-3.5 rounded-xl text-sm font-black text-white bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {processing ? (
                <><IconSpinner /> Processing…</>
              ) : (
                `Confirm — Now Payable ${formatMoney(0, currency)}`
              )}
            </button>
          )}
          <ExtraGatewayButtons
            flow="organizer_membership"
            amountLabel={formatMoney(total, currency)}
            returnPath="/organizer-dashboard?section=upgrade"
            disabled={processing}
            onError={(msg) => setPayError(msg)}
            payload={{
              planId,
              billing,
              couponCode: appliedCoupon?.code,
              currency,
            }}
          />
        </div>
      </div>
    </div>
  );
}
