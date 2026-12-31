"use client";

import { useEffect, useState } from "react";
import type { InviteCreditPlanDef } from "@/lib/inviteCreditDefaults";
import PayPalPayButton from "@/components/PayPalPayButton";
import RazorpayPayButton, { type RazorpayApproval } from "@/components/RazorpayPayButton";
import ExtraGatewayButtons from "@/components/payments/ExtraGatewayButtons";
import { formatMoney } from "@/lib/currency";
import { useVisitorCurrency } from "@/lib/useVisitorCurrency";

type Billing = "monthly" | "annual";

const GATEWAYS = [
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

export default function InviteCreditCheckoutPanel({
  onBack,
  onComplete,
}: {
  onBack: () => void;
  onComplete: () => void;
}) {
  const [plans, setPlans] = useState<InviteCreditPlanDef[] | null>(null);
  const [plansError, setPlansError] = useState("");
  const [selectedCredits, setSelectedCredits] = useState<number | null>(null);
  const [billing, setBilling] = useState<Billing>("monthly");
  const [selectedGateway, setSelectedGateway] = useState<GatewayId>("razorpay");
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [payError, setPayError] = useState("");
  // Pack prices are USD. Razorpay charges in the buyer's own region currency (`rate` converts to it);
  // PayPal always charges in USD (see src/lib/payment-currency.ts). The server re-prices either way
  // (see previewInviteCreditCharge).
  const { currency: regionCurrency, rate, regionCurrency: homeCurrency } = useVisitorCurrency(selectedGateway);

  const loadPlans = () => {
    setPlans(null);
    setPlansError("");
    fetch("/api/v1/organizer/invite-credits/plans")
      .then((res) => res.json().catch(() => null).then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !Array.isArray(json?.data)) {
          setPlans([]);
          setPlansError(json?.error?.message ?? "Could not load invite credit packs.");
          return;
        }
        const data: InviteCreditPlanDef[] = json.data;
        setPlans(data);
        if (data.length) setSelectedCredits(data[0].credits);
      })
      .catch(() => {
        setPlans([]);
        setPlansError("Could not load invite credit packs.");
      });
  };

  useEffect(() => {
    const t = setTimeout(loadPlans, 0);
    return () => clearTimeout(t);
  }, []);

  const plan = plans?.find((p) => p.credits === selectedCredits) ?? null;
  const priceUsd = plan ? (billing === "annual" ? plan.annualPrice : plan.monthlyPrice) : 0;
  const toLocal = (usd: number) => Math.round(usd * rate * 100) / 100;
  const price = toLocal(priceUsd);
  // What the gateway actually charges is the pack price — nothing else is added to it.
  const nowPayable = price;
  const money = (n: number) => formatMoney(n, regionCurrency);

  const finalizePurchase = async (paid: { paypalOrderId: string } | RazorpayApproval) => {
    if (!plan) return;
    try {
      const res = await fetch("/api/v1/organizer/invite-credits/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          credits: plan.credits,
          billing,
          currency: regionCurrency,
          paidVia: paid && "paypalOrderId" in paid ? "paypal" : "razorpay",
          ...("paypalOrderId" in paid ? { paypalOrderId: paid.paypalOrderId } : {}),
          ...("razorpayPaymentId" in paid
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
        setPayError(json?.error?.message ?? "Couldn't complete your purchase. Please try again.");
        setProcessing(false);
        return;
      }
    } catch {
      setPayError("Couldn't reach the server. Check your connection and try again.");
      setProcessing(false);
      return;
    }
    setProcessing(false);
    setSuccess(true);
  };

  const createPayPalCreditsOrder = async () => {
    if (!plan) throw new Error("Choose a credit pack first.");
    const res = await fetch("/api/v1/organizer/invite-credits/paypal/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credits: plan.credits, billing, currency: regionCurrency }),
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

  const createRazorpayCreditsOrder = async () => {
    if (!plan) throw new Error("Choose a credit pack first.");
    const res = await fetch("/api/v1/organizer/invite-credits/razorpay/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credits: plan.credits, billing, currency: regionCurrency }),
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

  if (success) {
    return (
      <div className="max-w-lg mx-auto text-center space-y-4 py-10">
        <div className="w-14 h-14 rounded-full bg-[#1cac78]/10 flex items-center justify-center mx-auto">
          <svg className="w-7 h-7 text-[#1cac78]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Credits Added!</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">{plan?.credits} Submitter Invite Credits are ready to use.</p>
        <button onClick={onComplete} className="btn-red text-sm px-6 py-2.5">Go to Dashboard</button>
      </div>
    );
  }

  if (!plans) {
    return <div className="py-10 text-center text-sm text-slate-400">Loading credit packs…</div>;
  }

  if (plansError) {
    return (
      <div className="max-w-lg mx-auto py-10 space-y-4">
        <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white">
          <IconArrowLeft /> Back
        </button>
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{plansError}</p>
          <button type="button" onClick={loadPlans} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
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
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Buy Submitter Invite Credits</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">1 credit lets you invite one project to submit — works no matter which plan you&apos;re on.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Pack picker + Payment */}
        <div className="lg:col-span-2 space-y-6">
          {/* Validity Toggle */}
          <div className="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl px-5 py-4">
            <span className={`text-sm font-semibold ${billing === "monthly" ? "text-slate-800 dark:text-white" : "text-slate-400"}`}>30-Day Validity</span>
            <button
              onClick={() => setBilling((b) => (b === "monthly" ? "annual" : "monthly"))}
              className={`relative inline-flex h-6 w-11 cursor-pointer rounded-full border-2 border-transparent transition-colors ${billing === "annual" ? "bg-primary" : "bg-slate-200 dark:bg-slate-700"}`}
            >
              <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ${billing === "annual" ? "translate-x-5" : "translate-x-0"}`} />
            </button>
            <span className={`text-sm font-semibold ${billing === "annual" ? "text-slate-800 dark:text-white" : "text-slate-400"}`}>1-Year Validity</span>
          </div>

          {/* Credit Pack Picker */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Choose a Pack</h3>
            </div>
            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {plans.map((p) => {
                const isSelected = p.credits === selectedCredits;
                const packPrice = toLocal(billing === "annual" ? p.annualPrice : p.monthlyPrice);
                return (
                  <button
                    key={p.credits}
                    onClick={() => setSelectedCredits(p.credits)}
                    className={`rounded-xl border-2 p-4 text-left transition-all ${isSelected ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"}`}
                  >
                    <p className="text-lg font-black text-slate-900 dark:text-white">{p.credits}</p>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-2">Credits</p>
                    <p className="text-sm font-bold text-accent">{money(packPrice)}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Payment Method</h3>
            </div>
            <div className="p-4 space-y-3">
              {GATEWAYS.map((gw) => {
                const isSelected = selectedGateway === gw.id;
                return (
                  <button
                    key={gw.id}
                    onClick={() => setSelectedGateway(gw.id)}
                    className={`w-full text-left rounded-lg border transition-all duration-200 p-4 flex items-center gap-4 ${isSelected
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
            <div className="px-5 pb-4 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-600">
              <IconLock />
              <span>256-bit SSL encrypted. You will be securely redirected to {GATEWAYS.find((g) => g.id === selectedGateway)?.name} to complete payment.</span>
            </div>
            {selectedGateway === "paypal" && homeCurrency !== "USD" && (
              <p className="px-5 pb-4 -mt-2 text-xs text-slate-500 dark:text-slate-400">
                PayPal payments are charged in US dollars. Choose Razorpay to pay in {homeCurrency}.
              </p>
            )}
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:sticky lg:top-24 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Order Summary</h3>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-black text-slate-800 dark:text-white">{plan?.credits ?? 0} Invite Credits</p>
                  <p className="text-xs text-slate-400">{billing === "annual" ? "1-Year Validity" : "30-Day Validity"}</p>
                </div>
                <p className="text-lg font-black text-slate-900 dark:text-white">{money(price)}</p>
              </div>
              <div className="flex items-center justify-between font-semibold text-sm text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-3">
                <span>Total</span>
                <span>{money(price)}</span>
              </div>
              <div className="flex items-center justify-between font-black text-base text-slate-900 dark:text-white">
                <span>Now Payable</span>
                <span>{money(nowPayable)}</span>
              </div>
            </div>
          </div>

          {payError && <p className="text-xs text-red-500 text-center">{payError}</p>}

          {selectedGateway === "paypal" ? (
            <PayPalPayButton
              createOrder={createPayPalCreditsOrder}
              onApprove={handlePayPalApprove}
              onError={(msg) => msg && setPayError(msg)}
              disabled={processing || !plan}
            />
          ) : (
            <RazorpayPayButton
              amountLabel={money(nowPayable)}
              description="BoxOfficeZone submitter invite credits"
              createOrder={createRazorpayCreditsOrder}
              onApprove={handleRazorpayApprove}
              onError={(msg) => msg && setPayError(msg)}
              disabled={processing || !plan}
            />
          )}
          <ExtraGatewayButtons
            flow="invite_credits"
            amountLabel={money(nowPayable)}
            returnPath="/organizer-dashboard?section=upgrade"
            disabled={processing || !plan}
            onError={(msg) => setPayError(msg)}
            payload={{
              credits: selectedCredits,
              billing,
              currency: regionCurrency,
            }}
          />
        </div>
      </div>
    </div>
  );
}
