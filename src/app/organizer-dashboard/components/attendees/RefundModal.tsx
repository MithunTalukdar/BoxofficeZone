"use client";

import { useState } from "react";
import type { Attendee } from "./types";
import {
  NON_PROTECTED_PROCESSING_FEE_RATE,
  NON_PROTECTED_REFUND_RATE,
  PROTECTED_WINDOW_DAYS_BEFORE_EVENT,
  computeTicketRefund,
} from "@/lib/ticket-cancellation";
import { formatMoney } from "@/lib/currency";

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
function IconShield({ className = "w-4.5 h-4.5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <polyline points="9 12 11 14 15 10" />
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
function IconInfo() {
  return (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

export default function RefundModal({
  attendee,
  open,
  onClose,
  onRefund,
  presetQuantity,
  presetAmount,
  policy,
}: {
  attendee: Attendee | null;
  open: boolean;
  onClose: () => void;
  onRefund: (type: "full" | "partial", quantity?: number) => Promise<void>;
  /** Locks the quantity to a buyer-requested amount (approving a cancellation request). */
  presetQuantity?: number;
  /** Locks the displayed refund amount instead of recomputing it from unit price. */
  presetAmount?: number;
  /** Optional server-provided refund policy from PlatformSetting. */
  policy?: {
    nonProtectedRefundPct?: number;
    protectedWindowDaysBeforeEvent?: number;
    nonProtectedProcessingFeePct?: number;
  };
}) {
  const [qty, setQty] = useState(presetQuantity ?? 1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!open || !attendee) return null;

  const isApproval = presetQuantity != null;
  const isManual = attendee.source === "manual";
  const protectedOrder = attendee.ticketProtection;
  const effectiveQty = presetQuantity ?? qty;

  // Whether some tickets stay Confirmed after this refund ("Partially
  // Refunded") vs none remaining ("Refunded") is purely about ticket count —
  // never about the refunded amount, which follows the protection-based rate
  // below regardless of how many tickets are being refunded.
  const willRemainPartial = effectiveQty < attendee.quantity;

  const protectedDays = policy?.protectedWindowDaysBeforeEvent ?? PROTECTED_WINDOW_DAYS_BEFORE_EVENT;
  const feePct = policy?.nonProtectedProcessingFeePct ?? Math.round(NON_PROTECTED_PROCESSING_FEE_RATE * 100);
  const refundRate = protectedOrder
    ? 1
    : policy?.nonProtectedRefundPct !== undefined
      ? policy.nonProtectedRefundPct / 100
      : NON_PROTECTED_REFUND_RATE;
  const unitPrice = Number(attendee.unitPrice.replace(/[^0-9.]/g, ""));
  const refundAmount =
    presetAmount ??
    computeTicketRefund(unitPrice * effectiveQty, {
      ticketProtection: protectedOrder,
      refundRate,
      processingFeeRate: feePct / 100,
    }).refund;

  const handleConfirm = async () => {
    setSubmitting(true);
    setError("");
    try {
      await onRefund("partial", effectiveQty);
      onClose();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-[fadeSlide_0.25s_ease_forwards]">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-base font-black text-slate-900 dark:text-white truncate">
              {isApproval ? "Approve Cancellation" : "Refund"} · {attendee.buyerName}
            </h2>
            {protectedOrder && (
              <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-[#1cac78]/10 text-[#1cac78]">
                <IconShield className="w-2.5 h-2.5" /> Has Ticket Protection
              </span>
            )}
          </div>
          <button onClick={onClose} className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <IconX />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {isManual && (
            <div className="flex items-start gap-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-4 py-3">
              <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300 flex items-center justify-center shrink-0">
                <IconInfo />
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                This ticket was added manually from <strong>Box Office</strong>, so there&rsquo;s no payment on file to refund automatically. Confirming here
                only <strong>marks the order as refunded</strong> — if money changed hands (cash or at-venue online payment), you&rsquo;ll need to return it to the
                attendee yourself.
              </p>
            </div>
          )}

          {protectedOrder ? (
            <div className="flex items-start gap-3 rounded-xl bg-[#1cac78]/10 border border-[#1cac78]/25 px-4 py-4">
              <div className="w-9 h-9 rounded-lg bg-[#1cac78]/15 text-[#1cac78] flex items-center justify-center shrink-0">
                <IconShield />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                This attendee has <strong>Ticket Protection</strong>, so refunded tickets get a full <strong>100%</strong> refund with no processing fees — that&rsquo;s why they&rsquo;ll get the full amount for whatever quantity you refund below. Cancellation is accepted up to {protectedDays} days before the event.
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl bg-amber-500/10 border border-amber-500/25 px-4 py-4">
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                <IconShield />
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 leading-snug space-y-1.5">
                <p className="font-black text-amber-600 dark:text-amber-400">Partial Refund</p>
                <p>This booking is not covered by Ticket Protection; therefore, the applicable cancellation fee will apply.</p>
                <p>Additionally, a {feePct}% Processing and Transaction fee will be deducted if requested after purchase.</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  With Ticket Protection, cancellation extends to {protectedDays} days before the event for a full refund, with no processing fees.
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">
              {isApproval ? "Tickets requested by buyer" : "Tickets to refund"}
            </label>
            <div className="flex items-center gap-3">
              {isApproval ? (
                <span className="text-sm font-black text-slate-800 dark:text-white w-10 text-center tabular-nums">
                  {effectiveQty} / {attendee.quantity}
                </span>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    disabled={qty <= 1}
                    className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-primary/50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >
                    <IconMinus />
                  </button>
                  <span className="text-sm font-black text-slate-800 dark:text-white w-10 text-center tabular-nums">
                    {qty} / {attendee.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(attendee.quantity, q + 1))}
                    disabled={qty >= attendee.quantity}
                    className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-primary/50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >
                    <IconPlus />
                  </button>
                </>
              )}
              <span className={`ml-auto text-[10px] font-black px-2 py-1 rounded-full ${willRemainPartial ? "bg-amber-500/10 text-amber-500" : "bg-[#e22635]/10 text-[#e22635]"}`}>
                {willRemainPartial ? "Partially Refunded" : "Refunded"}
              </span>
            </div>
          </div>

          {isApproval ? (
            <div className="flex items-start gap-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-4 py-3">
              <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300 flex items-center justify-center shrink-0">
                <IconInfo />
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                This forwards the request to BoxOfficeZone admin, who makes the final call on the refund amount — approving here doesn&rsquo;t charge or refund anything yet.
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 rounded-lg px-3.5 py-2.5">
              <span>{isManual ? "Amount (not sent — record only)" : "Refund amount"}</span>
              <strong className="text-slate-800 dark:text-white">{formatMoney(refundAmount, attendee.currency)}</strong>
            </div>
          )}

          {error && <p className="text-xs text-red-500 text-center">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 btn-crimson text-sm py-3 disabled:opacity-60"
          >
            {submitting ? (
              <><IconSpinner /> Processing…</>
            ) : isApproval ? (
              "Approve & Send to Admin"
            ) : isManual ? (
              "Mark as Refunded"
            ) : (
              `Confirm Refund (${formatMoney(refundAmount, attendee.currency)})`
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
