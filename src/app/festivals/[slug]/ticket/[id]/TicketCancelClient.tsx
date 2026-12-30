"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useUser } from "@/context/UserContext";
import {
  NON_PROTECTED_PROCESSING_FEE_RATE,
  NON_PROTECTED_WINDOW_HOURS,
  PROTECTED_WINDOW_DAYS_BEFORE_EVENT,
  REFUND_WINDOW_LABEL,
  WALLET_REFUND_LABEL,
} from "@/lib/ticket-cancellation";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalVoteWatch";
import { getCurrencySymbol } from "@/lib/currency";

type OrderData = {
  id: string;
  bookingRef: string;
  festivalName: string;
  festivalSlug: string;
  ticketTypeName: string;
  quantity: number;
  unitPrice: number;
  total: number;
  currency: string;
  status: string;
  source: "checkout" | "manual";
  ticketProtection: boolean;
  buyerName: string;
  buyerEmail: string;
  createdAt: string;
  checkedInCount: number;
  eligibleForCancellation: boolean;
  eligibilityDeadline: string | null;
  refundRate: number;
  policy?: {
    nonProtectedWindowHours: number;
    protectedWindowDaysBeforeEvent: number;
    nonProtectedProcessingFeePct: number;
  };
  cancellationRequest: {
    status: "Pending" | "Rejected";
    quantity: number | null;
    requestedAt: string | null;
    refundMethod: string | null;
    estimatedRefund: number | null;
  } | null;
  cancellation: { cancelledAt: string; refundMethod: string | null; refundAmount: number | null } | null;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function money(n: number, currency: string) {
  return `${getCurrencySymbol(currency)}${n.toFixed(2)}`;
}

function IconSpinner() {
  return (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
function IconShield() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );
}
function IconCheckCircle() {
  return (
    <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}
function IconTicket() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
    </svg>
  );
}
function IconWallet() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12V7H5a2 2 0 010-4h14v4M3 5v14a2 2 0 002 2h16v-5M18 12a2 2 0 000 4h4v-4h-4z" />
    </svg>
  );
}
function IconBank() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 21h18M4 10h16M4 10l8-6 8 6M6 10v9m4-9v9m4-9v9m4-9v9" />
    </svg>
  );
}
function IconMinus() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" d="M5 12h14" />
    </svg>
  );
}
function IconPlus() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" d="M12 5v14M5 12h14" />
    </svg>
  );
}

export default function TicketCancelClient({ festivalSlug, orderId }: { festivalSlug: string; orderId: string }) {
  const t = usePageDict(pageDictionaries).ticketCancel;
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<OrderData | null>(null);
  const [error, setError] = useState("");

  const [quantity, setQuantity] = useState(1);
  const [refundMethod, setRefundMethod] = useState<"original" | "wallet">("original");
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState<{ quantity: number; refundMethod: string; estimatedRefund: number } | null>(null);

  // Must match the server-side check in the cancel route: wallet credit can
  // only go to the account that actually booked this ticket, not just any
  // signed-in creator account (this page itself is public/guest-accessible).
  const canUseWallet = !!user && user.role === "creator" && !!order && user.email.toLowerCase() === order.buyerEmail.toLowerCase();

  useEffect(() => {
    fetch(`/api/v1/festivals/${festivalSlug}/ticket/${orderId}`)
      .then((r) => r.json().then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (ok) {
          setOrder(json.data);
          setQuantity(1);
        } else setError(json.error?.message ?? t.errors.notFound);
      })
      .catch(() => setError(t.errors.generic))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [festivalSlug, orderId]);

  const handleCancel = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch(`/api/v1/festivals/${festivalSlug}/ticket/${orderId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity, refundMethod }),
      });
      const json = await res.json();
      if (res.ok) {
        setResult(json.data);
        setShowConfirm(false);
      } else {
        setSubmitError(json.error?.message ?? t.errors.cancelFailed);
      }
    } catch {
      setSubmitError(t.errors.cancelFailed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="order-page min-h-screen bg-white dark:bg-black">
        <div className="max-w-xl mx-auto px-4 sm:px-6 pt-24 sm:pt-28 pb-10 sm:pb-14">
          {loading ? (
            <div className="rounded-2xl border border-slate-100 dark:border-slate-800 py-16 text-center">
              <IconSpinner />
            </div>
          ) : error || !order ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-16 px-6 text-center">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{error || t.errors.notFound}</p>
            </div>
          ) : (
            <TicketCancelBody
              t={t}
              order={order}
              result={result}
              quantity={quantity}
              setQuantity={setQuantity}
              refundMethod={refundMethod}
              setRefundMethod={setRefundMethod}
              canUseWallet={canUseWallet}
              onRequestCancel={() => setShowConfirm(true)}
            />
          )}
        </div>
      </main>
      <Footer />

      {showConfirm && order && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => !submitting && setShowConfirm(false)} />
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-[fadeSlide_0.25s_ease_forwards]">
            <div className="px-6 pt-6 pb-2 text-center">
              <div className="w-12 h-12 rounded-full bg-[#e22635]/10 text-[#e22635] flex items-center justify-center mx-auto mb-3">
                <IconTicket />
              </div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">{t.confirmModal.title}</h2>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                {t.confirmModal.body
                  .replace("{quantity}", String(quantity))
                  .replace("{total}", String(order.quantity))
                  .replace("{plural}", order.quantity > 1 ? "s" : "")
                  .replace("{bookingRef}", order.bookingRef)}
              </p>
            </div>

            <div className="px-6 py-4">
              <div className="px-4 py-3 rounded-lg border border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {order.ticketProtection
                  ? "You have Ticket Protection, so you're covered for a full refund with no processing fees."
                  : `This booking is not covered by Ticket Protection, so the applicable cancellation fee applies, plus a ${order.policy?.nonProtectedProcessingFeePct ?? Math.round(NON_PROTECTED_PROCESSING_FEE_RATE * 100)}% processing & transaction fee — only part of your payment will be refunded.`} The exact refund amount is confirmed once the organizer/admin approves your request.
              </div>
              {submitError && <p className="text-xs text-red-500 text-center mt-3">{submitError}</p>}
            </div>

            <div className="px-6 pb-6 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                disabled={submitting}
                className="flex-1 btn-ghost text-xs px-4 py-3 disabled:opacity-60"
              >
                {t.confirmModal.keepTicket}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={submitting}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-black text-white shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed bg-[#e22635] hover:bg-[#c81f2c]"
              >
                {submitting ? (<><IconSpinner /> {t.confirmModal.submitting}</>) : t.confirmModal.submitRequest}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function TicketCancelBody({
  t,
  order,
  result,
  quantity,
  setQuantity,
  refundMethod,
  setRefundMethod,
  canUseWallet,
  onRequestCancel,
}: {
  t: import("@/lib/i18n/pages/festivalVoteWatch").Dict["ticketCancel"];
  order: OrderData;
  result: { quantity: number; refundMethod: string; estimatedRefund: number } | null;
  quantity: number;
  setQuantity: (q: number) => void;
  refundMethod: "original" | "wallet";
  setRefundMethod: (m: "original" | "wallet") => void;
  canUseWallet: boolean;
  onRequestCancel: () => void;
}) {
  const alreadyCancelled = !!order.cancellation;
  const pending = result ? { status: "Pending" as const, quantity: result.quantity, refundMethod: result.refundMethod, estimatedRefund: result.estimatedRefund } : order.cancellationRequest?.status === "Pending" ? order.cancellationRequest : null;
  const rejected = !result && order.cancellationRequest?.status === "Rejected" ? order.cancellationRequest : null;

  const deadlineStr = order.eligibilityDeadline ? formatDate(order.eligibilityDeadline) : null;
  const windowHours = order.policy?.nonProtectedWindowHours ?? NON_PROTECTED_WINDOW_HOURS;
  const protectedDays = order.policy?.protectedWindowDaysBeforeEvent ?? PROTECTED_WINDOW_DAYS_BEFORE_EVENT;
  const feePct = order.policy?.nonProtectedProcessingFeePct ?? Math.round(NON_PROTECTED_PROCESSING_FEE_RATE * 100);

  return (
    <>
      <p className="text-xs font-bold text-accent uppercase tracking-widest mb-1.5">{order.festivalName}</p>
      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">Manage Your Ticket</h1>

      <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-5 sm:p-6 space-y-4 mb-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{order.ticketTypeName}</p>
            <p className="text-xs text-slate-400 mt-0.5">
              {order.quantity} ticket{order.quantity > 1 ? "s" : ""} · Booked {formatDate(order.createdAt)}
            </p>
          </div>
          <span className="shrink-0 text-[10px] font-mono font-bold tracking-widest px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            {order.bookingRef}
          </span>
        </div>
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80 text-sm">
          <span className="text-slate-500 dark:text-slate-400 font-semibold">Total paid</span>
          <span className="font-extrabold text-slate-900 dark:text-white">{money(order.total, order.currency)}</span>
        </div>
        {order.ticketProtection && (
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
            <IconShield /> Ticket Protection added
          </div>
        )}
      </div>

      {alreadyCancelled && order.cancellation ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-500/10 p-6 sm:p-7 text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto mb-3">
            <IconCheckCircle />
          </div>
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-1.5">Cancellation approved</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm mx-auto">
            The organizer approved your request. A refund of <span className="font-bold text-slate-800 dark:text-slate-200">{money(order.cancellation.refundAmount ?? 0, order.currency)}</span> will
            be issued to your {order.cancellation.refundMethod === "Wallet" ? "BoxOfficeZone Wallet" : "original payment method"}
            {order.cancellation.refundMethod === "Wallet" ? " instantly" : `. Your refund will initiate within ${REFUND_WINDOW_LABEL}, depending on your bank`}.
          </p>
        </div>
      ) : pending ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/10 p-6 sm:p-7 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-500 text-white flex items-center justify-center mx-auto mb-3">
            <IconClock />
          </div>
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-1.5">Cancellation request submitted</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm mx-auto">
            You requested to cancel <span className="font-bold text-slate-800 dark:text-slate-200">{pending.quantity}</span> ticket(s).
            This is awaiting approval from the event organizer and BoxOfficeZone admin — {order.ticketProtection ? "you have Ticket Protection, so you're covered for a full refund" : `since this booking is not covered by Ticket Protection, the applicable cancellation fee and a ${feePct}% processing & transaction fee apply, so only part of your payment will be refunded`}.
            You&apos;ll see the exact refund amount once it&apos;s approved.
          </p>
        </div>
      ) : rejected && !order.eligibleForCancellation ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/5 dark:bg-red-500/10 p-6 sm:p-7 text-center">
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-1.5">Cancellation request declined</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm mx-auto">
            The organizer declined your request to cancel {rejected.quantity} ticket(s), and the cancellation window for this booking has since closed.
            No refund will be issued.
          </p>
        </div>
      ) : !order.eligibleForCancellation ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 sm:p-7 text-center">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
            {order.source === "manual"
              ? "This ticket was added by the organizer at the venue and can't be cancelled online — contact the organizer directly."
              : order.checkedInCount > 0
              ? "This booking can't be cancelled after check-in."
              : order.status !== "Confirmed"
              ? `This booking is currently ${order.status.toLowerCase()} and can't be cancelled.`
              : order.ticketProtection
              ? `The cancellation window closed${deadlineStr ? ` on ${deadlineStr}` : ""} (${protectedDays} days before the event).`
              : `The ${windowHours}-hour cancellation window for this booking has passed.`}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {rejected && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-3.5">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Your last cancellation request ({rejected.quantity} ticket{(rejected.quantity ?? 0) > 1 ? "s" : ""}) was declined by the organizer. You can submit a new request below.
              </p>
            </div>
          )}

          <div className={`rounded-xl border p-4 ${order.ticketProtection ? "border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-500/10" : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40"}`}>
            {order.ticketProtection ? (
              <>
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5"><IconShield /> Full refund — Ticket Protection</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  You added Ticket Protection, so you&apos;re covered for a 100% refund with no processing fees if requested{deadlineStr ? ` by ${deadlineStr}` : ""} (up to {protectedDays} days before the event).
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Partial refund</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Not covered by Ticket Protection — the applicable cancellation fee applies (you get {Math.round(order.refundRate * 100)}% of the ticket price), and a {feePct}% processing &amp; transaction fee is also deducted. Available if requested within {windowHours} hours of purchase{deadlineStr ? ` (by ${deadlineStr})` : ""}.
                </p>
              </>
            )}
          </div>

          {order.quantity > 1 && (
            <div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2.5">Tickets to cancel</p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                  className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-primary/50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  <IconMinus />
                </button>
                <span className="text-sm font-black text-slate-800 dark:text-white w-10 text-center tabular-nums">
                  {quantity} / {order.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(order.quantity, quantity + 1))}
                  disabled={quantity >= order.quantity}
                  className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-primary/50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  <IconPlus />
                </button>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 px-4 py-3 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            {order.ticketProtection
              ? "You have Ticket Protection, so you'll get a full refund with no processing fees once approved."
              : `This booking is not covered by Ticket Protection, so the applicable cancellation fee applies, plus a ${feePct}% processing & transaction fee — only part of your payment will be refunded.`}
          </div>

          <div>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2.5">Refund method</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRefundMethod("original")}
                className={`text-left p-4 rounded-xl border transition-all ${refundMethod === "original" ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <IconBank />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Original Payment Method</span>
                </div>
                <p className="text-[11px] text-slate-400">Takes {REFUND_WINDOW_LABEL}</p>
              </button>

              {canUseWallet && (
                <button
                  type="button"
                  onClick={() => setRefundMethod("wallet")}
                  className={`text-left p-4 rounded-xl border transition-all ${refundMethod === "wallet" ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <IconWallet />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">BoxOfficeZone Wallet</span>
                  </div>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">{WALLET_REFUND_LABEL}</p>
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onRequestCancel}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-black text-white shadow-md transition-all bg-[#e22635] hover:bg-[#c81f2c]"
          >
            Request Cancellation
          </button>
        </div>
      )}
    </>
  );
}
