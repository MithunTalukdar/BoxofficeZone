// Canned email bodies the admin can pick from when resolving a membership
// cancellation request, so they don't have to free-type every time — still
// fully editable afterward in the review panel's textarea.

export interface ApproveTemplateContext {
  planName: string;
  billing: "monthly" | "annual";
  paidVia: "wallet" | "razorpay" | "paypal" | "stripe" | "cashfree" | "card";
  accessUntilLabel: string;
  refundAmount: number;
  newWalletBalance?: number | null;
}

// The wallet field is a signed ledger — positive means still owing,
// negative means a credit owed to the user.
function walletBalancePhrase(newBalance: number): string {
  if (newBalance > 0) return `, which still leaves $${newBalance.toFixed(2)} owing on your wallet balance`;
  if (newBalance < 0) return `, bringing your wallet balance to a $${Math.abs(newBalance).toFixed(2)} credit you can use toward a future plan`;
  return ", fully settling your wallet balance";
}

export function approveTemplateBody(ctx: ApproveTemplateContext): string {
  const { billing, paidVia, accessUntilLabel, refundAmount, newWalletBalance } = ctx;
  if (billing === "monthly") {
    return `Per our monthly no-refund policy, the current billing month still counts as used — your plan stays active through ${accessUntilLabel}, after which your account moves to the Standard plan.`;
  }
  if (paidVia === "wallet") {
    return `The unused portion of your plan — $${refundAmount.toFixed(2)} — has been credited back to your wallet${newWalletBalance != null ? walletBalancePhrase(newWalletBalance) : ""}. Your account has been moved to the Standard plan effective immediately.`;
  }
  return `The unused portion of your plan — $${refundAmount.toFixed(2)} — has been refunded to your bank account. Your account has been moved to the Standard plan effective immediately.`;
}

export interface RejectTemplateOption {
  id: string;
  label: string;
  reason: string;
}

export const REJECT_TEMPLATES: RejectTemplateOption[] = [
  {
    id: "outside-window",
    label: "Outside cancellation window",
    reason: "Your cancellation request was submitted outside the eligible cancellation window for this billing cycle.",
  },
  {
    id: "duplicate",
    label: "Duplicate request",
    reason: "This appears to be a duplicate of a cancellation request that was already resolved on your account.",
  },
  {
    id: "insufficient-details",
    label: "Insufficient details provided",
    reason: "We couldn't verify this request with the details on file. Please contact support to proceed with cancellation.",
  },
  {
    id: "custom",
    label: "Custom reason",
    reason: "",
  },
];
