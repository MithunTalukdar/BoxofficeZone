import { prisma } from "@/lib/auth";
import {
  fullCommitmentAmount,
  computeExpiresAt,
  daysRemaining as computeDaysRemaining,
  computeRefund,
  planLabel,
  type MembershipRole,
  type PlanId,
  type Billing,
  type PaidVia,
} from "@/lib/membership";
import { getMembershipPricing } from "@/lib/server/pricing";
import {
  sendMembershipPurchaseEmail,
  sendMembershipCancelledEmail,
  sendMembershipDowngradedEmail,
  sendCancellationRequestedEmail,
  sendMembershipCancellationRejectedEmail,
} from "@/lib/server/membership-emails";
import { sendEmail } from "@/lib/email";
import { membershipGiftEmail } from "@/lib/email-templates";
import { membershipBadgeHtml } from "@/lib/server/membership-badge-email";
import { createNotification } from "@/lib/notifications";
import { getSiteUrl } from "@/lib/site-url";
import { logActivity, actorFromUserId } from "@/lib/activity-log";
import { grantMembershipCredits, expireMembershipCredits, type InviteLimitPlanId } from "@/lib/server/inviteCredits";
import { capturePayPalOrder, assertPayPalAmountMatches, PayPalError } from "@/lib/paypal";
import { assertRazorpayPayment, confirmRazorpayCapture, RazorpayError } from "@/lib/razorpay";
import { issueGatewayRefund, claimRefundRequest, isRefundRequestConflict } from "@/lib/server/refund-gateway";
import { isSupportedCurrency, getCurrencySymbol } from "@/lib/currency";
import { getExchangeRate } from "@/lib/server/geo-currency";
import { currencyForGateway } from "@/lib/payment-currency";
import type { MembershipSubscription, MembershipCoupon } from "@/generated/prisma/client";

const ROLE_LABEL: Record<MembershipRole, string> = { creator: "Creator", organizer: "Organizer" };

function manageUrl(role: MembershipRole) {
  return `${getSiteUrl()}/${role}-dashboard?section=upgrade`;
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function membershipField(role: MembershipRole) {
  return role === "creator" ? "creatorMembership" : "organizerMembership";
}
function walletDebtField(role: MembershipRole) {
  return role === "creator" ? "creatorWalletDebt" : "organizerWalletDebt";
}

// Festival.membership is the Pro/Premium badge shown on public festival
// cards — it has no billing of its own, it just mirrors whatever plan the
// festival's organizer account is actually on. Every place in this file that
// changes an organizer's account plan must call this afterwards so already-
// published festivals (and the "Membership Tier" field an admin sees on the
// Festivals panel) stay in sync instead of silently drifting from what the
// organizer's own Upgrade panel shows.
async function syncOrganizerFestivalsMembership(organizerId: string, role: MembershipRole, planId: PlanId, expiresAt: Date | null) {
  if (role !== "organizer") return;
  await prisma.festival.updateMany({
    where: { organizerId },
    data: { membership: planId, membershipExpiresAt: expiresAt },
  });
}

export class MembershipActionError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function getActiveSubscription(userId: string, role: MembershipRole) {
  return prisma.membershipSubscription.findFirst({
    where: { userId, role, status: "active" },
    orderBy: { purchasedAt: "desc" },
  });
}

function toSubLike(sub: MembershipSubscription) {
  return { planId: sub.planId, billing: sub.billing, paidVia: sub.paidVia, amount: Number(sub.amount), purchasedAt: sub.purchasedAt };
}

// Settles a subscription that's ending (via cancellation approval, downgrade,
// or being replaced by a new purchase): computes the refund for any unused
// annual term (0 for monthly, always) and decides where it goes —
// wallet-paid plans get the amount subtracted from their wallet balance
// (which can go negative — that's a credit owed *to* the user, not just debt
// clamped to zero), everything else is recorded as a bank-account refund.
// The full committed-term amount is always charged/debited up front at
// purchase, so this is the only place debt or refunds move for an ending
// subscription — there is no separate "outstanding balance that grows while
// active" concept.
function settleEndingSubscription(sub: MembershipSubscription, now: Date, includeCurrentMonth: boolean) {
  const refund = computeRefund(toSubLike(sub), now, { includeCurrentMonth });
  return {
    refundAmount: sub.paidVia === "wallet" ? 0 : refund,
    walletCredit: sub.paidVia === "wallet" ? refund : 0,
  };
}

// Admin-managed coupons (src/app/api/v1/admin/membership-coupons) — checked
// against role/user scoping, expiry, a global redemption cap, and a
// per-user single-use rule (MembershipCouponRedemption is the "used or not"
// record: a user can redeem a given coupon at most once, ever).
async function validateCoupon(userId: string, role: MembershipRole, rawCode: string): Promise<MembershipCoupon> {
  const code = rawCode.trim().toUpperCase();
  const coupon = await prisma.membershipCoupon.findUnique({ where: { code } });
  if (!coupon || coupon.status !== "active") {
    throw new MembershipActionError(404, "INVALID_COUPON", "Invalid coupon code.");
  }
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
    throw new MembershipActionError(400, "COUPON_EXPIRED", "This coupon has expired.");
  }
  if (coupon.role !== "both" && coupon.role !== role) {
    throw new MembershipActionError(400, "COUPON_NOT_APPLICABLE", "This coupon isn't valid for this account type.");
  }
  if (coupon.userId && coupon.userId !== userId) {
    throw new MembershipActionError(400, "COUPON_NOT_APPLICABLE", "This coupon isn't valid for your account.");
  }
  if (coupon.maxRedemptions !== null && coupon.currentRedemptions >= coupon.maxRedemptions) {
    throw new MembershipActionError(409, "COUPON_LIMIT_REACHED", "This coupon has reached its redemption limit.");
  }
  const used = await prisma.membershipCouponRedemption.findUnique({
    where: { couponId_userId: { couponId: coupon.id, userId } },
  });
  if (used) {
    throw new MembershipActionError(409, "COUPON_ALREADY_USED", "You've already used this coupon.");
  }
  return coupon;
}

// Read-only preview used by the checkout panel's "Apply" button — validates
// exactly the same rules purchaseMembership() will enforce, without
// spending the redemption.
export async function previewMembershipCoupon(userId: string, role: MembershipRole, code: string) {
  const coupon = await validateCoupon(userId, role, code);
  return { code: coupon.code, discountPercent: Number(coupon.discountPercent) };
}

// Recomputes the exact amount purchaseMembership() would charge for this
// plan/billing/coupon combination, without spending the coupon redemption or
// writing anything — used to price a PayPal order up front so the real
// charge matches what purchaseMembership() will verify afterwards. Kept as a
// small duplicate of purchaseMembership()'s own subtotal/discount math
// (rather than a shared extraction) since that math can't have side effects
// here — if it drifts, update both.
// `requestedCurrency` is the buyer's detected region currency (from
// /api/v1/currency/context) — plan prices are stored in USD (see
// getMembershipPricing), so this converts the USD amount into that currency
// the same "detect region, convert, charge in that" way ticket/submission/
// marketing checkout do, never trusting a client-supplied rate. Only used
// for a real gateway charge (Razorpay/PayPal) — the "Pay Later" wallet path
// stays USD, since the wallet debt ledger itself is USD-denominated (see
// purchaseMembership).
export async function previewMembershipCharge(
  userId: string,
  role: MembershipRole,
  input: { planId: Exclude<PlanId, "free">; billing: Billing; couponCode?: string },
  requestedCurrency?: string,
) {
  const subtotal = fullCommitmentAmount(input.planId, input.billing, await getMembershipPricing(role));
  let discountPct = 0;
  const couponCode = input.couponCode?.trim().toUpperCase() || undefined;
  if (couponCode) {
    const coupon = await validateCoupon(userId, role, couponCode);
    discountPct = Number(coupon.discountPercent);
  }
  const discount = discountPct ? Math.round(((subtotal * discountPct) / 100) * 100) / 100 : 0;
  const amountUsd = Math.round((subtotal - discount) * 100) / 100;

  const requested = requestedCurrency?.toUpperCase();
  const currency = requested && isSupportedCurrency(requested) ? requested : "USD";
  const rate = currency === "USD" ? 1 : await getExchangeRate("USD", currency);
  if (!rate || !Number.isFinite(rate) || rate <= 0) {
    throw new MembershipActionError(503, "RATE_UNAVAILABLE", "Could not confirm the exchange rate. Please retry.");
  }
  const amount = Math.round(amountUsd * rate * 100) / 100;

  return { amount, currency, rate };
}

// Finds every admin-created coupon this user could redeem right now —
// drives both the promo toast and the checkout page's "Available Coupon"
// list, so it's never hardcoded to a single fixed code. Includes coupons
// assigned specifically to this user as well as general ones, sorted by
// discount (best first).
export async function findAvailableCoupons(userId: string, role: MembershipRole) {
  const now = new Date();
  const candidates = await prisma.membershipCoupon.findMany({
    where: {
      status: "active",
      OR: [{ role: "both" }, { role }],
      AND: [{ OR: [{ userId: null }, { userId }] }],
    },
    orderBy: { createdAt: "desc" },
  });

  const available: { code: string; discountPercent: number }[] = [];
  for (const coupon of candidates) {
    if (coupon.expiresAt && coupon.expiresAt.getTime() < now.getTime()) continue;
    if (coupon.maxRedemptions !== null && coupon.currentRedemptions >= coupon.maxRedemptions) continue;
    const used = await prisma.membershipCouponRedemption.findUnique({
      where: { couponId_userId: { couponId: coupon.id, userId } },
    });
    if (used) continue;
    available.push({ code: coupon.code, discountPercent: Number(coupon.discountPercent) });
  }
  return available.sort((a, b) => b.discountPercent - a.discountPercent);
}

export async function getMembershipStatus(userId: string, role: MembershipRole) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { creatorWalletDebt: true, organizerWalletDebt: true, creatorMembership: true, organizerMembership: true },
  });
  const sub = await getActiveSubscription(userId, role);
  const now = new Date();
  const walletDebt = Number(user[walletDebtField(role)]);
  // Align UI status with server authorization guards (e.g. requireOrganizerProAccess)
  // when an admin/legacy account carries pro/premium on User without an active subscription row.
  const userPlan = user[membershipField(role)];
  const fallbackPlanId: PlanId = userPlan === "premium" || userPlan === "pro" ? userPlan : "free";
  const effectivePlanId: PlanId = sub ? (sub.planId as PlanId) : fallbackPlanId;
  const effectiveMembership =
    effectivePlanId === "premium" ? ("Premium" as const) : effectivePlanId === "pro" ? ("Pro" as const) : undefined;

  return {
    membership: effectiveMembership,
    planId: effectivePlanId,
    billing: sub?.billing as Billing | undefined,
    paidVia: sub?.paidVia as PaidVia | undefined,
    purchasedAt: sub?.purchasedAt.toISOString(),
    expiresAt: sub?.expiresAt.toISOString(),
    daysRemaining: sub ? computeDaysRemaining(sub.expiresAt, now) : null,
    walletDebt,
    cancellationStatus: sub?.cancellationStatus as "Pending" | "Rejected" | undefined,
    cancellationRequestedAt: sub?.cancellationRequestedAt?.toISOString(),
  };
}

export async function purchaseMembership(
  userId: string,
  role: MembershipRole,
  input: {
    planId: Exclude<PlanId, "free">;
    billing: Billing;
    paidVia: PaidVia;
    couponCode?: string;
    // Overrides the computed subtotal — used by flows that bundle a
    // discounted one-time upgrade fee (e.g. the festival submission
    // checkout) instead of the standard monthly/annual commitment amount.
    // Coupons don't stack with an override; the caller already decided
    // the final price.
    amountOverride?: number;
    // Required when paidVia is "paypal" — the order id returned by
    // /paypal/create-order, captured and verified below before anything is
    // written.
    paypalOrderId?: string;
    // Required when paidVia is "razorpay" — the order/payment/signature
    // returned by /razorpay/create-order + the Checkout widget, verified
    // below before anything is written.
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    // The buyer's detected region currency — only honored for a real
    // Razorpay/PayPal charge (never trusted as-is; re-priced/re-verified
    // below). "wallet" (Pay Later) always stays USD, since it's added
    // straight to the USD-denominated wallet debt ledger, not charged
    // through a gateway — see walletDebtDelta below.
    currency?: string;
  },
) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, name: true, email: true, creatorWalletDebt: true, organizerWalletDebt: true },
  });
  const now = new Date();
  const activeSub = await getActiveSubscription(userId, role);
  const existingDebt = Number(user[walletDebtField(role)]);

  if (input.paidVia === "wallet" && existingDebt > 0) {
    throw new MembershipActionError(409, "OUTSTANDING_BALANCE", "Clear your outstanding wallet balance with a real payment method before choosing Pay Later again.");
  }
  if (activeSub?.cancellationStatus === "Pending") {
    throw new MembershipActionError(409, "CANCELLATION_PENDING", "You have a pending cancellation request — wait for it to be resolved before purchasing a new plan.");
  }

  const gatewayPayment = input.paidVia === "paypal" || input.paidVia === "razorpay";
  // PayPal always settles in USD (see src/lib/payment-currency.ts); Razorpay uses the buyer's region currency.
  const requested = gatewayPayment ? currencyForGateway(input.currency?.toUpperCase() ?? "USD", input.paidVia) : undefined;
  const currency = requested && isSupportedCurrency(requested) ? requested : "USD";
  const rate = currency === "USD" ? 1 : await getExchangeRate("USD", currency);
  if (!rate || !Number.isFinite(rate) || rate <= 0) {
    throw new MembershipActionError(503, "RATE_UNAVAILABLE", "Could not confirm the exchange rate. Please retry.");
  }

  const subtotalUsd = input.amountOverride ?? fullCommitmentAmount(input.planId, input.billing, await getMembershipPricing(role));
  const subtotal = Math.round(subtotalUsd * rate * 100) / 100;
  let discountPct = 0;
  let couponRecord: MembershipCoupon | null = null;
  const couponCode = input.amountOverride === undefined ? input.couponCode?.trim().toUpperCase() || undefined : undefined;
  if (couponCode) {
    couponRecord = await validateCoupon(userId, role, couponCode);
    discountPct = Number(couponRecord.discountPercent);
  }
  const discount = discountPct ? Math.round((subtotal * discountPct) / 100 * 100) / 100 : 0;
  const amount = Math.round((subtotal - discount) * 100) / 100;

  let paypalCaptureId: string | null = null;
  let razorpayPaymentId: string | null = null;
  // Real PayPal/Razorpay verification only applies to a direct plan purchase
  // from the Upgrade Checkout panels. The submission-checkout's bundled
  // upgrade (amountOverride set) has no gateway order of its own to verify
  // against — it stays the existing dummy-gateway behavior rather than
  // silently failing to apply the upgrade it already promised the buyer.
  if (input.paidVia === "paypal" && input.amountOverride === undefined) {
    if (!input.paypalOrderId) {
      throw new MembershipActionError(400, "MISSING_PAYPAL_ORDER", "Missing PayPal order reference.");
    }
    try {
      const captured = await capturePayPalOrder(input.paypalOrderId);
      assertPayPalAmountMatches(captured, amount, currency);
      paypalCaptureId = captured.captureId;
    } catch (err) {
      if (err instanceof PayPalError) throw new MembershipActionError(err.status, "PAYPAL_ERROR", err.message);
      throw err;
    }
  } else if (input.paidVia === "razorpay" && input.amountOverride === undefined) {
    try {
      const { orderId, paymentId } = assertRazorpayPayment({
        orderId: input.razorpayOrderId,
        paymentId: input.razorpayPaymentId,
        signature: input.razorpaySignature,
      });
      await confirmRazorpayCapture(orderId, paymentId, amount, currency);
      razorpayPaymentId = paymentId;
    } catch (err) {
      if (err instanceof RazorpayError) throw new MembershipActionError(err.status, "RAZORPAY_ERROR", err.message);
      throw err;
    }
  }

  // Idempotency: a double-click, or a client retry after a lost response,
  // would otherwise re-verify (harmlessly — see capturePayPalOrder's
  // ORDER_ALREADY_CAPTURED handling / assertRazorpayPayment's stateless
  // check) and then double-grant a subscription for one real charge. If
  // this exact payment already backs a subscription, return it as-is
  // instead of purchasing again.
  if (paypalCaptureId || razorpayPaymentId) {
    const already = await prisma.membershipSubscription.findFirst({
      where: paypalCaptureId ? { paypalCaptureId } : { razorpayPaymentId },
    });
    if (already) return already;
  }

  let newSub;
  try {
    newSub = await prisma.$transaction(async (tx) => {
    let walletDebtDelta = 0;

    if (activeSub) {
      const { refundAmount, walletCredit } = settleEndingSubscription(activeSub, now, false);
      await tx.membershipSubscription.update({
        where: { id: activeSub.id },
        data: { status: "cancelled", cancelledAt: now, refundAmount: refundAmount || null },
      });
      walletDebtDelta -= walletCredit;
      // The old plan's included invite credits die with it — a fresh batch
      // is granted below for the new plan, they don't carry over or stack.
      if (role === "organizer") await expireMembershipCredits(tx, userId);
    }

    const created = await tx.membershipSubscription.create({
      data: {
        userId,
        role,
        planId: input.planId,
        billing: input.billing,
        paidVia: input.paidVia,
        amount,
        currency,
        couponCode: couponCode ?? null,
        purchasedAt: now,
        expiresAt: computeExpiresAt(now, input.billing),
        paypalOrderId: input.paidVia === "paypal" ? input.paypalOrderId : null,
        paypalCaptureId: paypalCaptureId,
        razorpayOrderId: input.paidVia === "razorpay" ? input.razorpayOrderId : null,
        razorpayPaymentId: razorpayPaymentId,
      },
    });
    if (role === "organizer") {
      await grantMembershipCredits(tx, userId, input.planId, input.billing, created.expiresAt);
    }

    if (input.paidVia === "wallet") walletDebtDelta += amount;
    const data: Record<string, unknown> = { [membershipField(role)]: input.planId };
    if (walletDebtDelta !== 0) {
      // Applies whatever this transaction moved: the new wallet charge (if
      // paid via wallet) plus/minus any credit or debt settled from the old
      // subscription being replaced. The balance is a real signed ledger —
      // it's never reset or clamped, so an existing credit (negative) is
      // never wiped out just because this particular purchase used a
      // different payment method.
      data[walletDebtField(role)] = Math.round((existingDebt + walletDebtDelta) * 100) / 100;
    }
    await tx.user.update({ where: { id: userId }, data });

    if (couponRecord) {
      // The unique(couponId, userId) constraint is the real race guard here
      // (this create throws if a concurrent purchase already redeemed it);
      // the pre-transaction validateCoupon() check above is just the
      // friendly up-front rejection.
      await tx.membershipCouponRedemption.create({
        data: { couponId: couponRecord.id, userId, role, subscriptionId: created.id },
      });
      await tx.membershipCoupon.update({
        where: { id: couponRecord.id },
        data: { currentRedemptions: { increment: 1 } },
      });
    }

    await logActivity(tx, {
      action: "membership.purchase",
      actor: { id: user.id, role, name: user.name, email: user.email },
      entityType: "MembershipSubscription",
      entityId: created.id,
      summary: `${user.name || user.email} purchased a ${input.planId} ${role} membership (${input.billing}, ${input.paidVia}, ${getCurrencySymbol(currency)}${amount.toFixed(2)}).`,
      metadata: { role, planId: input.planId, billing: input.billing, paidVia: input.paidVia, amount, couponCode: couponCode ?? null, replacedSubscriptionId: activeSub?.id ?? null },
    });

    return created;
    });
  } catch (err) {
    // Backstop for the narrow race the pre-check above can't catch (two
    // near-simultaneous requests for the same payment both pass it before
    // either commits) — the unique constraint on paypalCaptureId/
    // razorpayPaymentId is what actually settles it; the loser lands here
    // and gets the winner's row instead of erroring.
    if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002" && (paypalCaptureId || razorpayPaymentId)) {
      const already = await prisma.membershipSubscription.findFirst({
        where: paypalCaptureId ? { paypalCaptureId } : { razorpayPaymentId },
      });
      if (already) return already;
    }
    throw err;
  }

  await syncOrganizerFestivalsMembership(userId, role, newSub.planId as PlanId, newSub.expiresAt);
  await sendMembershipPurchaseEmail(user, newSub);
  return newSub;
}

// Filing a cancellation request changes nothing about the plan — it only
// flags the subscription for admin review. If rejected, everything is
// already exactly as it was.
export async function requestCancellation(userId: string, role: MembershipRole) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, name: true, email: true } });
  const sub = await getActiveSubscription(userId, role);
  if (!sub) throw new MembershipActionError(404, "NO_ACTIVE_PLAN", "You don't have an active plan to cancel.");
  if (sub.cancellationStatus === "Pending") {
    throw new MembershipActionError(409, "ALREADY_PENDING", "You already have a cancellation request pending admin review.");
  }

  // Single-stage — straight to admin, no organizer party for a membership
  // refund (see docs/refund-system-plan.md §1). Estimated at "standard"
  // mode (no current-month refund); the admin can still pick "full" mode
  // when approving, which recomputes the real amount at that time.
  const estimate = settleEndingSubscription(sub, new Date(), false);
  let updated;
  try {
    [updated] = await prisma.$transaction([
      prisma.membershipSubscription.update({
        where: { id: sub.id },
        data: { cancellationStatus: "Pending", cancellationRequestedAt: new Date(), cancellationRejectionReason: null },
      }),
      prisma.refundRequest.create({
        data: {
          entityType: "MembershipSubscription",
          entityId: sub.id,
          requestedById: userId,
          requestedByRole: role,
          requestedAmount: estimate.refundAmount || estimate.walletCredit,
          currency: sub.currency,
          gateway: sub.paidVia,
          status: "pending_admin",
        },
      }),
    ]);
  } catch (err) {
    // The cancellationStatus === "Pending" check above is racy (TOCTOU) — the
    // partial unique index on refund_request is the real guard against two
    // concurrent requests for the same subscription. Both writes are in one
    // transaction so a conflict here leaves cancellationStatus untouched
    // rather than "Pending" with no RefundRequest behind it.
    if (isRefundRequestConflict(err)) {
      throw new MembershipActionError(409, "ALREADY_PENDING", "You already have a cancellation request pending admin review.");
    }
    throw err;
  }

  await logActivity(prisma, {
    action: "membership.cancel_request",
    actor: { id: user.id, role, name: user.name, email: user.email },
    entityType: "MembershipSubscription",
    entityId: sub.id,
    summary: `${user.name || user.email} requested to cancel their ${sub.planId} ${role} membership (est. refund ${getCurrencySymbol(sub.currency)}${(estimate.refundAmount || estimate.walletCredit).toFixed(2)}).`,
    metadata: { role, planId: sub.planId, estimatedRefund: estimate.refundAmount || estimate.walletCredit },
  }).catch((err) => console.error("Failed to log membership.cancel_request:", err));

  await sendCancellationRequestedEmail(user, updated);
  return updated;
}

export async function approveCancellation(subscriptionId: string, opts: { refundMode?: "standard" | "full"; message?: string; adminId?: string } = {}) {
  const sub = await prisma.membershipSubscription.findUnique({ where: { id: subscriptionId } });
  if (!sub || sub.cancellationStatus !== "Pending") {
    throw new MembershipActionError(409, "NO_PENDING_REQUEST", "This subscription has no pending cancellation request.");
  }
  const user = await prisma.user.findUniqueOrThrow({ where: { id: sub.userId }, select: { id: true, name: true, email: true } });
  const role = sub.role as MembershipRole;

  const now = new Date();
  const includeCurrentMonth = opts.refundMode === "full";
  const { refundAmount, walletCredit } = settleEndingSubscription(sub, now, includeCurrentMonth);
  // Monthly plans keep access through expiresAt (no refund either way); the
  // reminder sweep's expiry pass reverts membership then. Annual/wallet plans
  // that produced a refund/credit end access immediately.
  const revertNow = sub.billing !== "monthly";
  let newWalletBalance: number | null = null;

  const pendingRefundRequest = await prisma.refundRequest.findFirst({
    where: { entityType: "MembershipSubscription", entityId: sub.id, status: "pending_admin" },
  });

  // Atomic compare-and-swap — closes the same race as the generic admin
  // refund-requests route (see claimRefundRequest's own comment): without
  // it, two concurrent approveCancellation calls for the same subscription
  // both pass the cancellationStatus === "Pending" check above before
  // either writes back, and both go on to call the gateway. When there's no
  // backing RefundRequest row (shouldn't normally happen — cancellationStatus
  // only ever becomes "Pending" via requestCancellation, which always
  // creates one) there's nothing to claim, so this falls back to the prior,
  // unguarded behavior rather than blocking a legitimate admin action.
  let refundRequest = pendingRefundRequest;
  if (pendingRefundRequest) {
    const claimed = await claimRefundRequest(pendingRefundRequest.id);
    if (!claimed) {
      throw new MembershipActionError(409, "NO_PENDING_REQUEST", "This subscription has no pending cancellation request.");
    }
    refundRequest = await prisma.refundRequest.findUniqueOrThrow({ where: { id: pendingRefundRequest.id } });
  }

  // Only razorpay/paypal subscriptions need a real gateway call — wallet
  // credit (walletCredit > 0) is applied directly to User.*WalletDebt below,
  // same as it always has been. This is the fix for the gap flagged in
  // docs/refund-system-plan.md §2: previously refundAmount was just written
  // onto the row with no gateway ever called.
  let gatewayRefundId: string | null = null;
  if (refundAmount > 0 && (sub.paidVia === "razorpay" || sub.paidVia === "paypal")) {
    try {
      const result = await issueGatewayRefund({
        gateway: sub.paidVia,
        razorpayPaymentId: sub.razorpayPaymentId,
        paypalCaptureId: sub.paypalCaptureId,
        amount: refundAmount,
        currency: sub.currency,
        idempotencyKey: refundRequest?.id ?? `membership-cancellation-${sub.id}`,
      });
      gatewayRefundId = result.gatewayRefundId;
    } catch (err) {
      const message = err instanceof Error ? err.message : "The refund could not be processed.";
      if (refundRequest) {
        await prisma.refundRequest.update({
          where: { id: refundRequest.id },
          data: { status: "failed", failureReason: message, adminDecisionAt: now, approvedAmount: refundAmount },
        });
      }
      // 500, not 502/504 — Cloudflare silently replaces those specific
      // status codes with its own generic error page (see PayPalError).
      throw new MembershipActionError(500, "GATEWAY_ERROR", message);
    }
  }

  let updated;
  try {
    updated = await prisma.$transaction(async (tx) => {
    const result = await tx.membershipSubscription.update({
      where: { id: sub.id },
      data: {
        status: "cancelled",
        cancelledAt: now,
        refundAmount: refundAmount || null,
        cancellationStatus: null,
        cancellationRequestedAt: null,
      },
    });
    const data: Record<string, unknown> = {};
    if (walletCredit > 0) {
      const current = await tx.user.findUniqueOrThrow({ where: { id: sub.userId }, select: { [walletDebtField(role)]: true } });
      newWalletBalance = Math.round((Number((current as Record<string, unknown>)[walletDebtField(role)]) - walletCredit) * 100) / 100;
      data[walletDebtField(role)] = newWalletBalance;
    }
    if (revertNow) data[membershipField(role)] = "free";
    // The subscription's own status flips to "cancelled" right here
    // regardless of revertNow (that's what the "current plan" display
    // reads), even though organizerMembership deliberately lags behind for
    // monthly plans until their natural expiry. Expiring the plan-included
    // invite credits at this same moment — not waiting for that lagging
    // field — keeps what an organizer sees as "used up" consistent with
    // what they see as their current plan, instead of showing usable
    // credits from a plan the UI already calls cancelled.
    if (role === "organizer") await expireMembershipCredits(tx, sub.userId);
    if (Object.keys(data).length) await tx.user.update({ where: { id: sub.userId }, data });
    if (refundRequest) {
      await tx.refundRequest.update({
        where: { id: refundRequest.id },
        data: {
          status: "refunded",
          adminDecisionAt: now,
          adminDecisionById: opts.adminId ?? null,
          adminNote: opts.message ?? null,
          approvedAmount: refundAmount || walletCredit,
          gatewayRefundId,
          gatewayRefundedAmount: refundAmount || walletCredit,
          refundedAt: now,
        },
      });
    }
    return result;
    });
  } catch (err) {
    // An unexpected failure here (as opposed to the gateway-call catch
    // above, which already sets "failed" itself) would otherwise leave this
    // row stuck in "processing" forever, since claimRefundRequest only ever
    // claims from pending_admin/failed.
    if (refundRequest) {
      await prisma.refundRequest.updateMany({ where: { id: refundRequest.id, status: "processing" }, data: { status: "pending_admin" } });
    }
    throw err;
  }

  await logActivity(prisma, {
    action: "membership.cancel_approve",
    actor: opts.adminId ? await actorFromUserId(prisma, opts.adminId, "admin") : { id: null, role: "admin" },
    entityType: "MembershipSubscription",
    entityId: sub.id,
    // refundAmount is in the subscription's own charge currency (a gateway
    // refund); walletCredit (mutually exclusive with it — see
    // settleEndingSubscription) is always USD, same as the wallet ledger.
    summary: `Admin approved ${user.name || user.email}'s ${role} membership cancellation (refund ${getCurrencySymbol(sub.currency)}${refundAmount.toFixed(2)}, wallet credit $${walletCredit.toFixed(2)}).`,
    metadata: { role, planId: sub.planId, refundAmount, walletCredit, refundMode: opts.refundMode ?? "standard", userId: sub.userId },
  }).catch((err) => console.error("Failed to log membership.cancel_approve:", err));

  if (revertNow) await syncOrganizerFestivalsMembership(sub.userId, role, "free", null);
  await sendMembershipCancelledEmail(user, updated, { refundAmount, walletCredit, newWalletBalance, customMessage: opts.message });
  return { refundAmount, walletCredit, sub: updated };
}

export async function rejectCancellation(subscriptionId: string, reason: string, message?: string, adminId?: string) {
  const sub = await prisma.membershipSubscription.findUnique({ where: { id: subscriptionId } });
  if (!sub || sub.cancellationStatus !== "Pending") {
    throw new MembershipActionError(409, "NO_PENDING_REQUEST", "This subscription has no pending cancellation request.");
  }
  const user = await prisma.user.findUniqueOrThrow({ where: { id: sub.userId }, select: { id: true, name: true, email: true } });

  const refundRequest = await prisma.refundRequest.findFirst({
    where: { entityType: "MembershipSubscription", entityId: sub.id, status: "pending_admin" },
  });

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.membershipSubscription.update({
      where: { id: sub.id },
      data: { cancellationStatus: "Rejected", cancellationRequestedAt: null, cancellationRejectionReason: reason },
    });
    if (refundRequest) {
      await tx.refundRequest.update({
        where: { id: refundRequest.id },
        data: { status: "rejected_by_admin", adminDecisionAt: new Date(), adminDecisionById: adminId ?? null, adminNote: reason },
      });
    }
    return result;
  });

  await logActivity(prisma, {
    action: "membership.cancel_reject",
    actor: adminId ? await actorFromUserId(prisma, adminId, "admin") : { id: null, role: "admin" },
    entityType: "MembershipSubscription",
    entityId: sub.id,
    summary: `Admin rejected ${user.name || user.email}'s membership cancellation request${reason ? ` — "${reason}"` : ""}.`,
    metadata: { userId: sub.userId, reason },
  }).catch((err) => console.error("Failed to log membership.cancel_reject:", err));

  await sendMembershipCancellationRejectedEmail(user, updated, reason, message);
  return updated;
}

export async function downgradeMembership(userId: string, role: MembershipRole) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });
  const sub = await getActiveSubscription(userId, role);
  if (!sub || sub.planId !== "premium") {
    throw new MembershipActionError(409, "NOT_ELIGIBLE", "Only Premium plans can be downgraded to Pro.");
  }
  if (sub.cancellationStatus === "Pending") {
    throw new MembershipActionError(409, "CANCELLATION_PENDING", "You have a pending cancellation request — wait for it to be resolved before downgrading.");
  }

  const now = new Date();
  const { refundAmount, walletCredit } = settleEndingSubscription(sub, now, false);

  const newSub = await prisma.$transaction(async (tx) => {
    await tx.membershipSubscription.update({
      where: { id: sub.id },
      data: { status: "downgraded", cancelledAt: now, refundAmount: refundAmount || null },
    });
    if (walletCredit > 0) {
      const current = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { [walletDebtField(role)]: true } });
      const newBalance = Math.round((Number((current as Record<string, unknown>)[walletDebtField(role)]) - walletCredit) * 100) / 100;
      await tx.user.update({ where: { id: userId }, data: { [walletDebtField(role)]: newBalance } });
    }
    // The Premium plan's included invite credits don't carry over —
    // downgrading grants Pro's own (typically smaller) batch instead.
    if (role === "organizer") await expireMembershipCredits(tx, userId);
    // A fresh, already-settled Pro plan starts immediately — no new charge,
    // matching the previous client-only downgrade behavior.
    const created = await tx.membershipSubscription.create({
      data: {
        userId,
        role,
        planId: "pro",
        billing: sub.billing,
        paidVia: sub.paidVia,
        amount: 0,
        purchasedAt: now,
        expiresAt: computeExpiresAt(now, sub.billing as Billing),
      },
    });
    if (role === "organizer") await grantMembershipCredits(tx, userId, "pro", sub.billing as Billing, created.expiresAt);
    await tx.user.update({ where: { id: userId }, data: { [membershipField(role)]: "pro" } });
    await logActivity(tx, {
      action: "membership.downgrade",
      actor: { id: user.id, role, name: user.name, email: user.email },
      entityType: "MembershipSubscription",
      entityId: created.id,
      summary: `${user.name || user.email} downgraded their ${role} membership from Premium to Pro (refund ${getCurrencySymbol(sub.currency)}${refundAmount.toFixed(2)}, wallet credit $${walletCredit.toFixed(2)}).`,
      metadata: { role, previousSubscriptionId: sub.id, refundAmount, walletCredit },
    });
    return created;
  });

  await syncOrganizerFestivalsMembership(userId, role, "pro", newSub.expiresAt);
  await sendMembershipDowngradedEmail(user, sub, newSub, { refundAmount, walletCredit });
  return { refundAmount, walletCredit, newSub };
}

// Admin override from the admin panel's membership editor (AdminMembershipEditor)
// — grants or revokes a plan directly, bypassing payment/wallet entirely
// (amount is always 0, paidVia "admin"). Any currently active subscription is
// cancelled first with no refund/credit movement, since nothing was actually
// paid through the platform for an admin-granted plan. "free" just reverts
// the account with no replacement subscription; otherwise a new
// MembershipSubscription is created expiring per the chosen duration —
// "monthly"/"annual" compute the same way a real purchase would, "custom"
// uses the admin's chosen date directly.
export async function adminSetMembership(
  userId: string,
  role: MembershipRole,
  input: { planId: PlanId; duration?: "monthly" | "annual" | "custom"; expiresAt?: Date },
  // Set by the admin's "Gift Membership" panel — a routine tier edit from
  // the Users/Creators tables should stay silent, but a deliberate gift
  // sends the recipient the same "gift from BoxOfficeZone" email the
  // auto-membership campaign uses, plus a notification and activity log
  // entry, so it doesn't look like a random unexplained account change.
  giftOpts?: { sendGiftEmail: boolean; message?: string; adminName?: string | null },
) {
  const now = new Date();
  const activeSub = await getActiveSubscription(userId, role);

  const result = await prisma.$transaction(async (tx) => {
    if (activeSub) {
      await tx.membershipSubscription.update({
        where: { id: activeSub.id },
        data: { status: "cancelled", cancelledAt: now },
      });
      if (role === "organizer") await expireMembershipCredits(tx, userId);
    }

    if (input.planId === "free") {
      await tx.user.update({ where: { id: userId }, data: { [membershipField(role)]: "free" } });
      return null;
    }

    const billing: Billing = input.duration === "annual" ? "annual" : "monthly";
    const expiresAt = input.duration === "custom" && input.expiresAt ? input.expiresAt : computeExpiresAt(now, billing);

    const created = await tx.membershipSubscription.create({
      data: {
        userId,
        role,
        planId: input.planId,
        billing,
        paidVia: "admin",
        amount: 0,
        purchasedAt: now,
        expiresAt,
      },
    });
    if (role === "organizer") await grantMembershipCredits(tx, userId, input.planId as InviteLimitPlanId, billing, expiresAt);
    await tx.user.update({ where: { id: userId }, data: { [membershipField(role)]: input.planId } });
    return created;
  });

  await syncOrganizerFestivalsMembership(userId, role, input.planId, result?.expiresAt ?? null);

  if (result && giftOpts?.sendGiftEmail) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, name: true, email: true } });
    const planName = planLabel(input.planId as PlanId);
    const roleLabel = ROLE_LABEL[role];
    const bodyText =
      giftOpts.message?.trim() ||
      `Hi ${user.name},\n\nWe're gifting you a complimentary ${planName} ${roleLabel.toLowerCase()} membership — completely free, no strings attached.\n\nIt's active until ${fmtDate(result.expiresAt)}. Enjoy everything ${planName} has to offer!\n\n— The BoxOfficeZone Team`;
    const html = membershipGiftEmail({ bodyText, planName, expiresDateLabel: fmtDate(result.expiresAt), manageUrl: manageUrl(role), planBadgeHtml: await membershipBadgeHtml(input.planId) });
    await sendEmail({ to: user.email, subject: `A gift from BoxOfficeZone — ${planName} membership, on us!`, html });

    await createNotification(prisma, {
      userId: user.id,
      source: "System",
      title: `${planName} Membership Gifted`,
      body: `You've received a complimentary ${planName} ${roleLabel.toLowerCase()} membership, active until ${fmtDate(result.expiresAt)}.`,
      link: manageUrl(role),
      audience: role,
    });

    await logActivity(prisma, {
      action: "admin.membership_gifted",
      actor: { id: null, role: "admin", name: giftOpts.adminName ?? undefined },
      entityType: "User",
      entityId: user.id,
      summary: `${giftOpts.adminName || "An admin"} gifted ${user.name || user.email} a ${planName} ${role} membership.`,
      metadata: { role, planId: input.planId, expiresAt: result.expiresAt.toISOString() },
    }).catch((err) => console.error("Failed to log admin.membership_gifted:", err));
  }

  return result;
}

export { planLabel };
