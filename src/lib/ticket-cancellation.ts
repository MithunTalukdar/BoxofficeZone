// Refund policy for self-service ticket cancellation. Orders with Ticket
// Protection get a full refund if requested any time up until
// PROTECTED_WINDOW_DAYS_BEFORE_EVENT days before the event starts. Orders
// without protection only get a partial refund, and only if requested
// within NON_PROTECTED_WINDOW_HOURS of purchase.
export const NON_PROTECTED_REFUND_RATE = 0.3;
export const NON_PROTECTED_WINDOW_HOURS = 24;
export const PROTECTED_WINDOW_DAYS_BEFORE_EVENT = 7;

// On top of the cancellation fee, an unprotected cancellation also loses a 5% Processing &
// Transaction fee (of the amount paid for the cancelled tickets), deducted from what's refunded.
// Ticket Protection = full refund with no processing fee.
export const NON_PROTECTED_PROCESSING_FEE_RATE = 0.05;

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * What a cancelled booking actually gets back.
 *  - Protected: the full amount paid, no fees.
 *  - Unprotected: `refundRate` of the amount paid (the rest is the cancellation fee), minus the 5%
 *    processing & transaction fee, never below zero.
 * `paid` is what the buyer paid for the tickets being cancelled (after any coupon discount).
 */
export function computeTicketRefund(
  paid: number,
  opts: { ticketProtection: boolean; refundRate: number; processingFeeRate?: number },
) {
  if (opts.ticketProtection) return { refund: round2(paid), cancellationFee: 0, processingFee: 0 };
  const feeRate =
    opts.processingFeeRate !== undefined && Number.isFinite(opts.processingFeeRate)
      ? Math.max(0, Math.min(1, opts.processingFeeRate))
      : NON_PROTECTED_PROCESSING_FEE_RATE;
  const share = paid * opts.refundRate;
  const processingFee = Math.min(share, paid * feeRate);
  return {
    refund: Math.max(0, round2(share - processingFee)),
    cancellationFee: round2(paid - share),
    processingFee: round2(processingFee),
  };
}

export const REFUND_WINDOW_LABEL = "5–7 business days";
export const WALLET_REFUND_LABEL = "Instant";

export function getCancellationEligibility(opts: {
  ticketProtection: boolean;
  createdAt: Date;
  eventStartDate: Date | null;
  now?: Date;
  // Fraction (0-1) refunded on an unprotected cancellation — defaults to the
  // hardcoded NON_PROTECTED_REFUND_RATE for client-side callers that can't
  // reach the database; server call sites should pass the admin-configured
  // PlatformSetting.ticketNonProtectedRefundPct / 100 instead (see
  // src/lib/server/protection-fee.ts's getRefundCutoffConfig).
  nonProtectedRate?: number;
  nonProtectedWindowHours?: number;
  protectedWindowDaysBeforeEvent?: number;
}): { eligible: boolean; deadline: Date | null; refundRate: number } {
  const now = opts.now ?? new Date();

  if (opts.ticketProtection) {
    const days =
      opts.protectedWindowDaysBeforeEvent !== undefined && Number.isFinite(opts.protectedWindowDaysBeforeEvent)
        ? Math.max(0, opts.protectedWindowDaysBeforeEvent)
        : PROTECTED_WINDOW_DAYS_BEFORE_EVENT;
    const deadline = opts.eventStartDate
      ? new Date(opts.eventStartDate.getTime() - days * 24 * 60 * 60 * 1000)
      : null;
    return { eligible: !deadline || now <= deadline, deadline, refundRate: 1 };
  }

  const hours =
    opts.nonProtectedWindowHours !== undefined && Number.isFinite(opts.nonProtectedWindowHours)
      ? Math.max(0, opts.nonProtectedWindowHours)
      : NON_PROTECTED_WINDOW_HOURS;
  const deadline = new Date(opts.createdAt.getTime() + hours * 60 * 60 * 1000);
  return { eligible: now <= deadline, deadline, refundRate: opts.nonProtectedRate ?? NON_PROTECTED_REFUND_RATE };
}
