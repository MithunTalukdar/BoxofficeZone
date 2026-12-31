export type MembershipRole = "creator" | "organizer";
export type PlanId = "free" | "pro" | "premium";
export type Billing = "monthly" | "annual";
export type PaidVia = "wallet" | "razorpay" | "paypal" | "stripe" | "cashfree" | "card" | "admin";

// Shared by both the organizer and creator upgrade panels — same tiers, same
// prices, so one source of truth instead of two copies drifting apart.
export const PLAN_PRICING: Record<PlanId, { monthly: number; annual: number }> = {
  free: { monthly: 0, annual: 0 },
  pro: { monthly: 14.99, annual: 12.42 },
  premium: { monthly: 39.99, annual: 33.25 },
};

export type PlanPricingTable = Record<PlanId, { monthly: number; annual: number }>;

export const MONTHS_COMMITTED: Record<Billing, number> = { monthly: 1, annual: 12 };
const DAY_MS = 24 * 60 * 60 * 1000;

// Full amount owed for the committed term — the whole year up front for
// annual billing, one month for monthly billing. `pricing` defaults to the
// hardcoded table but callers that need the admin-editable, per-role prices
// (see src/lib/server/pricing.ts getMembershipPricing) should pass it in.
export function fullCommitmentAmount(planId: PlanId, billing: Billing, pricing: PlanPricingTable = PLAN_PRICING): number {
  if (planId === "free") return 0;
  const monthlyRate = pricing[planId][billing];
  return Math.round(monthlyRate * MONTHS_COMMITTED[billing] * 100) / 100;
}

// Calendar months elapsed from purchase through the given date. Cancelling
// mid-month still counts that month as used — matches the policy already
// communicated in the upgrade UI ("cancelling mid-month still counts the
// current month as used").
export function monthsUsed(purchasedAt: Date, asOf: Date, billing: Billing): number {
  const raw = (asOf.getFullYear() - purchasedAt.getFullYear()) * 12 + (asOf.getMonth() - purchasedAt.getMonth()) + 1;
  const committed = MONTHS_COMMITTED[billing];
  return Math.min(Math.max(raw, 1), committed);
}

export interface SubscriptionLike {
  planId: string;
  billing: string;
  paidVia: string;
  amount: number;
  purchasedAt: Date;
}

// Refund for a cancelled annual plan — the unused remaining months are
// refunded, regardless of payment method (the full committed-term amount is
// always charged/debited up front, whether that's a real gateway or the
// wallet Pay-Later balance, so "unused months" is meaningful either way).
// Monthly billing never refunds — the single committed month is always fully
// used up per policy. Where the refund actually lands (bank account vs
// wallet-debt reduction) is decided by the caller based on `paidVia`.
//
// `includeCurrentMonth` is the admin's "Full" refund mode: normally the
// in-progress month still counts as used (never refunded, same as before),
// but the admin can choose to also refund that month.
export function computeRefund(sub: SubscriptionLike, asOf: Date, opts: { includeCurrentMonth?: boolean } = {}): number {
  if (sub.billing !== "annual") return 0;
  const used = monthsUsed(sub.purchasedAt, asOf, "annual");
  const effectiveUsed = opts.includeCurrentMonth ? Math.max(used - 1, 0) : used;
  const unusedMonths = MONTHS_COMMITTED.annual - effectiveUsed;
  if (unusedMonths <= 0) return 0;
  const monthlyShare = sub.amount / MONTHS_COMMITTED.annual;
  return Math.round(monthlyShare * unusedMonths * 100) / 100;
}

export function computeExpiresAt(purchasedAt: Date, billing: Billing): Date {
  const expires = new Date(purchasedAt);
  if (billing === "annual") expires.setFullYear(expires.getFullYear() + 1);
  else expires.setMonth(expires.getMonth() + 1);
  return expires;
}

export function daysRemaining(expiresAt: Date, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / DAY_MS));
}

export function planLabel(planId: PlanId): string {
  return planId === "premium" ? "Premium" : planId === "pro" ? "Pro" : "Standard";
}
