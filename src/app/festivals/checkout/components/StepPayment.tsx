"use client";
import { ticketSummary, type TicketCoupon, type TicketPayment } from "@/lib/ticket-summary";


import { useRef, useState } from "react";
import type { Festival } from "@/lib/data";
import type { SelectedTicket, UserDetails, CheckoutCurrency } from "./CheckoutClient";
import PayPalPayButton from "@/components/PayPalPayButton";
import RazorpayPayButton, { type RazorpayApproval } from "@/components/RazorpayPayButton";
import ExtraGatewayButtons from "@/components/payments/ExtraGatewayButtons";

/* ── Icons ── */
function IconTag() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}
function IconTicket() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
      <path d="M13 5v2M13 17v2M13 11v2" />
    </svg>
  );
}
function IconArrowLeft() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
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
function IconPercent() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <line x1="19" y1="5" x2="5" y2="19" /><circle cx="6.5" cy="6.5" r="2.5" /><circle cx="17.5" cy="17.5" r="2.5" />
    </svg>
  );
}
function IconPrice() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}
function IconShield() {
  return (
    <svg className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  );
}

/* ── Payment Gateways ──
 * "card" and "upi" are both Razorpay under the hood (same hosted
 * checkout.js modal, which already supports every method listed below) —
 * split into two tiles purely so "Credit/Debit Card" reads as its own
 * explicit option instead of being folded into a generic "Razorpay" tile. */
const RAZORPAY_LOGO = (
  <svg viewBox="0 0 120 32" className="h-6 w-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Simplified Razorpay-style wordmark */}
    <rect x="0" y="4" width="24" height="24" rx="4" fill="#2E6EE1" />
    <path d="M6 22L12 10L18 22" stroke="white" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M8 18H16" stroke="white" strokeWidth="2" />
    <text x="30" y="22" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="14" fill="currentColor" className="fill-slate-800 dark:fill-white">Razorpay</text>
  </svg>
);

const GATEWAYS = [
  {
    id: "card" as const,
    name: "Credit/Debit Card",
    tagline: "Visa, Mastercard, RuPay, Amex — via Razorpay",
    badge: "RECOMMENDED",
    badgeColor: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-400/30",
    logo: RAZORPAY_LOGO,
  },
  {
    id: "upi" as const,
    name: "UPI / Netbanking / Wallets",
    tagline: "UPI, Net Banking, Wallets, EMI — via Razorpay",
    badge: "",
    badgeColor: "",
    logo: RAZORPAY_LOGO,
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

export default function StepPayment({
  fest,
  tickets,
  userDetails,
  holdId,
  appliedCoupon,
  onApplyCoupon,
  onSuccess,
  onBack,
  ticketProtection,
  onToggleProtection,
  currencyCtx,
  protectionPct,
}: {
  fest: Festival;
  tickets: SelectedTicket[];
  userDetails: UserDetails;
  holdId: string;
  appliedCoupon: TicketCoupon | null;
  onApplyCoupon: (coupon: TicketCoupon | null) => void;
  onSuccess: (payment: TicketPayment) => void;
  onBack: () => void;
  ticketProtection: boolean;
  onToggleProtection: (val: boolean) => void;
  currencyCtx: CheckoutCurrency;
  // Admin-configured Ticket Protection rate (%) — see Finance → Protection
  // Fees. Display-only; the server always recomputes the real charge.
  protectionPct: number;
}) {
  // Coupon
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  // Gateway
  const [selectedGateway, setSelectedGateway] = useState<GatewayId>("card");
  const paypalUsd = selectedGateway === "paypal" && currencyCtx.visitorCurrency !== "USD";
  const rate = paypalUsd ? currencyCtx.rate / currencyCtx.usdRate : currencyCtx.rate;
  const symbol = paypalUsd ? "$" : currencyCtx.visitorSymbol;
  const shown = (n: number) => n.toFixed(2);

  // Processing
  const submitting = useRef(false);
  const freeRequest = useRef<{ cart: string; id: string } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [purchaseError, setPurchaseError] = useState("");

  // Pricing
  const { discount, protectionFee, platformFee, grandTotal, free } = ticketSummary(tickets, appliedCoupon, ticketProtection, protectionPct, rate);
  const platformFeePct = tickets.find(t => t.absorbFees === false && t.feePct)?.feePct ?? 0;
  const ticketLines = tickets.map(t => ({
    ticketTypeId: t.id, quantity: t.quantity, venueId: t.selectedVenueId ?? null,
    date: t.selectedRawDate ?? null, time: t.selectedRawTime ?? null,
  }));
  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponError("");
    setCouponSuccess("");
    setApplyingCoupon(true);
    try {
      const res = await fetch("/api/v1/tickets/validate-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ festivalId: fest.id, code }),
      });
      const json = await res.json();
      if (res.ok) {
        onApplyCoupon({ code: json.data.code, discount: json.data.value, fixed: json.data.type !== "percentage" });
        setCouponSuccess("Coupon applied.");
        setCouponInput("");
      } else {
        setCouponError(json.error?.message ?? "Invalid coupon code. Please check and try again.");
      }
    } catch {
      setCouponError("Could not check this code. Please try again.");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    onApplyCoupon(null);
    setCouponSuccess("");
  };

  const submitPurchase = async (paid?: { paypalOrderId: string } | RazorpayApproval) => {
    if (submitting.current) return;
    submitting.current = true;
    try {
      const res = await fetch("/api/v1/tickets/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          festivalId: fest.id,
          tickets: ticketLines,
          ...(!paid ? { paidVia: "free", freeRequestId: freeRequest.current?.id } : {}),
          buyerName: userDetails.fullName,
          holdId, buyerEmail: userDetails.email,
          buyerPhone: userDetails.phone || undefined,
          customAnswers: userDetails.customAnswers ?? undefined,
          discountCode: appliedCoupon?.code,
          ticketProtection,
          checkoutCurrency: currencyCtx.visitorCurrency,
          ...(paid && "paypalOrderId" in paid ? { paidVia: "paypal", paypalOrderId: paid.paypalOrderId } : {}),
          ...(paid && "razorpayPaymentId" in paid
            ? {
                paidVia: "razorpay",
                razorpayOrderId: paid.razorpayOrderId,
                razorpayPaymentId: paid.razorpayPaymentId,
                razorpaySignature: paid.razorpaySignature,
              }
            : {}),
        }),
      });
      const json = await res.json();
      if (res.ok) {
        onSuccess(json.data);
      } else {
        setPurchaseError(json.error?.message ?? "Payment failed. Please try again.");
      }
    } catch {
      setPurchaseError("Payment failed. Please try again.");
    } finally {
      submitting.current = false;
      setProcessing(false);
    }
  };

  const createPayPalTicketOrder = async () => {
    const res = await fetch("/api/v1/tickets/paypal/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        festivalId: fest.id,
        tickets: ticketLines,
        holdId, buyerEmail: userDetails.email,
        discountCode: appliedCoupon?.code,
        ticketProtection,
        checkoutCurrency: currencyCtx.visitorCurrency,
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start PayPal checkout.");
    if (json.data.currency !== "USD" || json.data.amount !== grandTotal)
      throw new Error("The converted total changed. Refresh your checkout to review it.");
    return json.data.orderId as string;
  };

  const handlePayPalApprove = async (orderId: string) => {
    setProcessing(true);
    setPurchaseError("");
    await submitPurchase({ paypalOrderId: orderId });
  };

  const createRazorpayTicketOrder = async () => {
    const res = await fetch("/api/v1/tickets/razorpay/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        festivalId: fest.id,
        tickets: ticketLines,
        holdId, buyerEmail: userDetails.email,
        discountCode: appliedCoupon?.code,
        ticketProtection,
        checkoutCurrency: currencyCtx.visitorCurrency,
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start Razorpay checkout.");
    if (json.data.currency !== currencyCtx.visitorCurrency || json.data.amount !== grandTotal)
      throw new Error("The total changed. Refresh your checkout to review it.");
    return json.data as { orderId: string; amount: number; currency: string; keyId: string };
  };

  const handleRazorpayApprove = async (approval: RazorpayApproval) => {
    setProcessing(true);
    setPurchaseError("");
    await submitPurchase(approval);
  };

  return (
    <div className="space-y-5 animate-[fadeSlide_0.4s_ease_forwards]">
      <div className="text-center">
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">
          {free ? "Review your booking" : "Complete Payment"}
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm">
          {free ? "These tickets are free. No payment is required." : "Review your order and select a payment method"}
        </p>
        {!free && (currencyCtx.converted || paypalUsd) && (
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5">
            Charged in {paypalUsd ? "USD" : currencyCtx.visitorCurrency} — converted from {currencyCtx.festivalCurrency}, the festival&apos;s set currency.{paypalUsd ? " PayPal always charges in US dollars." : ""}
          </p>
        )}
      </div>

      {/* Order Summary */}
      <div className="glass rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-500 flex items-center gap-2">
            <IconTicket /> Order Summary
          </h3>
        </div>
        <div className="px-5 py-4 space-y-2.5 text-sm">
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {tickets.map((t) => (
              <div key={t.id} className="flex items-start justify-between py-2.5 first:pt-0 last:pb-0">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {t.name} <span className="text-slate-400 dark:text-slate-500 text-xs ml-1.5">x {t.quantity}</span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.selectedVenueName ?? fest.name}</p>
                  {t.selectedDate && (
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                      {t.selectedDateLabel ?? t.selectedDate}
                      {t.selectedFromTime && ` · ${t.selectedFromTime}${t.selectedToTime ? `–${t.selectedToTime}` : ""}`}
                      {t.selectedTimezone ? ` (${t.selectedTimezone})` : ""}
                    </p>
                  )}
                </div>
                <span className="font-bold text-slate-800 dark:text-slate-200 shrink-0 ml-4">{symbol}{shown(t.price * t.quantity * rate)}</span>
              </div>
            ))}
          </div>

          {/* Ticket Protection Section */}
          {!free && <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80">
            <div className={`p-4 rounded-lg border transition-all duration-300 ${ticketProtection
              ? "border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-500/10 shadow-sm"
              : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50"
              }`}>
              <div className="flex items-center justify-between gap-3 mb-2.5">
                <div className="flex items-center gap-2">
                  <IconShield />
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    Ticket Protection
                  </span>
                </div>
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                  +{symbol}{shown(protectionFee)}
                </span>
              </div>

              <div className="text-[11px] text-slate-650 dark:text-slate-400 space-y-2 leading-relaxed">
                <p>Purchase with confidence. With Ticket Protection you will receive a 100% refund if for any reason:</p>
                <ul className="list-disc pl-4 space-y-1 text-slate-500 dark:text-slate-450">
                  <li>You decide to cancel your purchase any time up until 7 days before the event starts</li>
                  <li>The event is canceled or does not take place</li>
                  <li>You cannot attend the event due to unforeseen circumstances</li>
                </ul>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => onToggleProtection(!ticketProtection)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${ticketProtection
                    ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-600 active:scale-[0.97]"
                    : "bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 active:scale-[0.97]"
                    }`}
                >
                  {ticketProtection ? (
                    <>
                      <IconCheck />
                      Added Protection
                    </>
                  ) : (
                    "Add Protection"
                  )}
                </button>
              </div>
            </div>
          </div>}

          {appliedCoupon && (
            <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 text-xs font-semibold pt-2.5">
              <span className="flex items-center gap-1.5"><IconPercent /> Coupon ({appliedCoupon.code})</span>
              <span>-{symbol}{shown(discount)}</span>
            </div>
          )}

          {platformFee > 0 && (
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-450 text-xs font-semibold pt-2">
              <span className="flex items-center gap-1.5">
                <IconPercent /> BoxOfficeZone {platformFeePct}%
              </span>
              <span>+{symbol}{shown(platformFee)}</span>
            </div>
          )}

          {ticketProtection && (
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-450 text-xs font-semibold pt-2">
              <span className="flex items-center gap-1.5">
                <IconShield /> Ticket Protection
              </span>
              <span>+{symbol}{shown(protectionFee)}</span>
            </div>
          )}

          <div className="flex items-center justify-between font-black text-base text-slate-900 dark:text-white border-t border-slate-100 dark:border-slate-800 pt-3 mt-1.5">
            <span>Total</span>
            <span className="text-primary dark:text-blue-400">{symbol}{shown(Number(grandTotal))}</span>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1 pt-1 border-t border-slate-100 dark:border-slate-800">
            <IconPrice /> Tickets for: <span className="font-semibold text-slate-600 dark:text-slate-400 ml-0.5">{userDetails.fullName}</span>
          </p>
        </div>
      </div>

      {/* Coupon Code */}
      {!free && <div className="glass rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-500 flex items-center gap-2">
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
                  Discount applied. You save {symbol}{shown(discount)}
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
                  id="input-coupon"
                  type="text"
                  placeholder="Enter coupon code"
                  value={couponInput}
                  onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); setCouponError(""); }}
                  onKeyDown={(e) => e.key === "Enter" && handleApplyCoupon()}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 text-sm font-mono uppercase tracking-widest focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                />
                <button
                  onClick={handleApplyCoupon}
                  disabled={applyingCoupon}
                  id="btn-apply-coupon"
                  className="px-5 py-2.5 rounded-lg text-sm font-bold btn-red text-white shrink-0 disabled:opacity-60"
                >
                  {applyingCoupon ? "Checking…" : "Enter"}
                </button>
              </div>
              {couponError && <p className="text-xs text-red-500">{couponError}</p>}
              {couponSuccess && <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">{couponSuccess}</p>}
            </>
          )}
        </div>
      </div>}

      {/* Payment Method Selection */}
      {!free && <div className="glass rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-500">
            Payment Method
          </h3>
        </div>
        <div className="p-4 space-y-3">
          {GATEWAYS.map((gw) => {
            const isSelected = selectedGateway === gw.id;
            return (
              <button
                key={gw.id}
                onClick={() => { setSelectedGateway(gw.id); setPurchaseError(""); }}
                id={`gateway-${gw.id}`}
                className={`w-full text-left rounded-lg border transition-all duration-200 p-4 flex items-center gap-4 ${isSelected
                  ? "border-primary dark:border-blue-500 bg-primary/5 dark:bg-blue-500/10"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50"
                  }`}
              >
                {/* Radio */}
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${isSelected ? "border-primary bg-primary" : "border-slate-300 dark:border-slate-600"
                  }`}>
                  {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </div>

                {/* Logo area */}
                <div className="w-28 shrink-0">{gw.logo}</div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{gw.name}</span>
                    {gw.badge && (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${gw.badgeColor}`}>
                        {gw.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{gw.tagline}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Security note */}
        <div className="px-5 pb-4 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-600">
          <IconLock />
          <span>256-bit SSL encrypted. You will be securely redirected to {selectedGateway === "paypal" ? "PayPal" : "Razorpay"} to complete payment.</span>
        </div>
      </div>}

      {purchaseError && (
        <div role="alert" className="p-3 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-lg text-xs font-medium">{purchaseError}</div>
      )}

      {processing && <p role="status" className="text-sm font-semibold text-accent">{free ? "Confirming booking…" : "Confirming payment…"}</p>}
      {/* Navigation */}
      <div aria-busy={processing} className="payment-controls flex items-center justify-between gap-4 pt-2">
        <button
          onClick={onBack}
          disabled={processing}
          id="btn-payment-back"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 transition-all duration-200 disabled:opacity-50"
        >
          <IconArrowLeft /> Back
        </button>
        {free ? (
          <button type="button" disabled={processing} className="btn-red rounded-xl px-5 py-3 font-bold disabled:opacity-60"
            onClick={() => {
              const cart = JSON.stringify([fest.id, userDetails.email, ticketLines, appliedCoupon?.code, ticketProtection, currencyCtx.visitorCurrency]);
              if (cart !== freeRequest.current?.cart) freeRequest.current = { cart, id: crypto.randomUUID() };
              setPurchaseError("");
              setProcessing(true);
              void submitPurchase();
            }}>
            {processing ? "Booking…" : "Book free tickets"}
          </button>
        ) : selectedGateway === "paypal" ? (
          <div className="w-56 max-w-full">
            <p className="text-xs text-slate-500 dark:text-slate-400 text-right mb-1.5">Pay {symbol}{shown(Number(grandTotal))} with PayPal</p>
            <PayPalPayButton
              createOrder={createPayPalTicketOrder}
              onApprove={handlePayPalApprove}
              onError={(msg) => msg && setPurchaseError(msg)}
              disabled={processing}
            />
          </div>
        ) : (
          <div className="w-56 max-w-full">
            <RazorpayPayButton
              amountLabel={`${symbol}${shown(Number(grandTotal))}`}
              description="BoxOfficeZone ticket order"
              createOrder={createRazorpayTicketOrder}
              onApprove={handleRazorpayApprove}
              onError={(msg) => msg && setPurchaseError(msg)}
              disabled={processing}
            />
          </div>
        )}
      </div>

      {!free && (
        <ExtraGatewayButtons
          flow="ticket"
          amountLabel={`${symbol}${shown(Number(grandTotal))}`}
          returnPath={`/festivals/${fest.slug}`}
          disabled={processing}
          onError={(msg) => setPurchaseError(msg)}
          payload={{
            festivalId: fest.id,
            tickets: ticketLines,
            buyerName: userDetails.fullName,
            buyerEmail: userDetails.email,
            buyerPhone: userDetails.phone || undefined,
            customAnswers: userDetails.customAnswers ?? undefined,
            discountCode: appliedCoupon?.code,
            ticketProtection,
            checkoutCurrency: currencyCtx.visitorCurrency,
            holdId,
          }}
        />
      )}
    </div>
  );
}
