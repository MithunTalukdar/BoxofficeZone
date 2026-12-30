import { prisma } from "@/lib/auth";
import type { PrismaClient, Prisma, InviteCreditPurchase, User } from "@/generated/prisma/client";
import { INVITE_CREDIT_PLAN_DEFAULTS, type InviteCreditPlanDef } from "@/lib/inviteCreditDefaults";
import { INVITE_LIMITS, INVITE_WINDOW_DAYS } from "@/lib/invite-limits";
import { sendEmail } from "@/lib/email";
import { inviteCreditPurchaseEmail } from "@/lib/email-templates";
import { createNotification } from "@/lib/notifications";
import { logActivity } from "@/lib/activity-log";
import { getSiteUrl } from "@/lib/site-url";
import { capturePayPalOrder, assertPayPalAmountMatches, PayPalError } from "@/lib/paypal";
import { assertRazorpayPayment, confirmRazorpayCapture, RazorpayError } from "@/lib/razorpay";
import { isSupportedCurrency, formatMoney } from "@/lib/currency";
import { currencyForGateway } from "@/lib/payment-currency";
import { getExchangeRate } from "@/lib/server/geo-currency";

type DbClient = PrismaClient | Prisma.TransactionClient;

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export type InviteLimitPlanId = "free" | "pro" | "premium";
export type InviteBilling = "monthly" | "annual";
export type InvitePaidVia = "wallet" | "razorpay" | "paypal";

const DEFAULT_LIMITS: Record<InviteLimitPlanId, Record<InviteBilling, number>> = {
  free: { monthly: 0, annual: 0 },
  pro: INVITE_LIMITS.pro,
  premium: INVITE_LIMITS.premium,
};

export class InviteCreditActionError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Admin-editable credit pack pricing — falls back to the hardcoded defaults
// until an admin saves changes via /api/v1/admin/invite-credits/plans.
export async function getInviteCreditPlans(): Promise<InviteCreditPlanDef[]> {
  const rows = await prisma.inviteCreditPlan.findMany({ orderBy: { order: "asc" } });
  if (rows.length === 0) return INVITE_CREDIT_PLAN_DEFAULTS;
  return rows.map((r) => ({ credits: r.credits, monthlyPrice: Number(r.monthlyPrice), annualPrice: Number(r.annualPrice) }));
}

export async function setInviteCreditPlans(plans: InviteCreditPlanDef[]) {
  await prisma.$transaction([
    prisma.inviteCreditPlan.deleteMany({}),
    prisma.inviteCreditPlan.createMany({
      data: plans.map((p, order) => ({ order, credits: p.credits, monthlyPrice: p.monthlyPrice, annualPrice: p.annualPrice })),
    }),
  ]);
}

// Admin-editable per-membership-tier free invite grants — falls back to the
// hardcoded INVITE_LIMITS (plus a "free" tier, which defaults to 0/0) until
// an admin saves an override for that planId.
export async function getInviteLimits(): Promise<Record<InviteLimitPlanId, Record<InviteBilling, number>>> {
  const rows = await prisma.inviteLimitOverride.findMany();
  const table: Record<InviteLimitPlanId, Record<InviteBilling, number>> = {
    free: { ...DEFAULT_LIMITS.free },
    pro: { ...DEFAULT_LIMITS.pro },
    premium: { ...DEFAULT_LIMITS.premium },
  };
  for (const row of rows) {
    if (row.planId === "free" || row.planId === "pro" || row.planId === "premium") {
      table[row.planId] = { monthly: row.monthly, annual: row.annual };
    }
  }
  return table;
}

export async function setInviteLimit(planId: InviteLimitPlanId, monthly: number, annual: number) {
  return prisma.inviteLimitOverride.upsert({
    where: { planId },
    create: { planId, monthly, annual },
    update: { monthly, annual },
  });
}

// Grants the free invite credits a membership plan includes — called
// whenever an organizer's Pro/Premium plan is purchased, renewed, gifted, or
// restored from a downgrade. `expiresAt` is always the *subscription's* own
// expiresAt, so this batch of credits naturally stops being usable exactly
// when the membership does, with no separate expiry sweep needed. A planId
// with a 0 grant (e.g. an admin has zeroed out Pro's grant, or planId is
// "free") creates nothing. Pass `tx` to run inside the caller's own
// membership-change transaction, keeping the grant atomic with the plan
// change itself.
export async function grantMembershipCredits(
  client: DbClient,
  organizerId: string,
  planId: InviteLimitPlanId,
  billing: InviteBilling,
  expiresAt: Date,
) {
  const limits = await getInviteLimits();
  const credits = limits[planId][billing];
  if (credits <= 0) return;
  await client.inviteCreditPurchase.create({
    data: {
      organizerId,
      credits,
      source: "membership",
      billing,
      amount: 0,
      paidVia: "plan",
      expiresAt,
    },
  });
}

// Pulls forward the expiry of any still-unexpired membership-granted credit
// rows to "now" — used whenever a membership ends before its own natural
// expiresAt (replaced by a new purchase, downgraded, or cancelled with an
// immediate revert), so leftover plan credits don't outlive the plan that
// granted them. Purchased add-on credits (source="purchase") are never
// touched by this — they keep whatever validity window the organizer paid
// for, independent of membership status.
export async function expireMembershipCredits(client: DbClient, organizerId: string) {
  const now = new Date();
  await client.inviteCreditPurchase.updateMany({
    where: { organizerId, source: "membership", expiresAt: { gt: now } },
    data: { expiresAt: now },
  });
}

// Every unexpired credit row for this organizer, split by source — the
// numbers shown on the Upgrade page and returned by the invite quota check.
export async function getCreditBreakdown(organizerId: string) {
  const rows = await prisma.inviteCreditPurchase.findMany({
    where: { organizerId, expiresAt: { gt: new Date() } },
  });
  const sum = (source: "membership" | "purchase") =>
    rows.filter((r) => r.source === source).reduce((s, r) => s + Math.max(0, r.credits - r.creditsUsed), 0);
  const total = (source: "membership" | "purchase") => rows.filter((r) => r.source === source).reduce((s, r) => s + r.credits, 0);
  const used = (source: "membership" | "purchase") => rows.filter((r) => r.source === source).reduce((s, r) => s + r.creditsUsed, 0);

  return {
    membershipRemaining: sum("membership"),
    membershipTotal: total("membership"),
    membershipUsed: used("membership"),
    purchasedRemaining: sum("purchase"),
    purchasedTotal: total("purchase"),
    purchasedUsed: used("purchase"),
    totalRemaining: sum("membership") + sum("purchase"),
    totalGranted: total("membership") + total("purchase"),
    totalUsed: used("membership") + used("purchase"),
  };
}

// Consumes one credit for a genuinely new invite — draws from
// membership-granted rows first (oldest-expiring first within that group),
// only touching purchased add-on rows once every membership row is
// exhausted. No-op (returns false) if nothing is available.
async function consumeCredit(tx: Prisma.TransactionClient, organizerId: string) {
  const rows = await tx.inviteCreditPurchase.findMany({
    where: { organizerId, expiresAt: { gt: new Date() } },
    orderBy: { expiresAt: "asc" },
  });
  const available = rows.filter((row) => row.creditsUsed < row.credits);
  const target = available.find((row) => row.source === "membership") ?? available[0];
  if (!target) return false;
  const change = await tx.inviteCreditPurchase.updateMany({
    where: { id: target.id, creditsUsed: target.creditsUsed, expiresAt: { gt: new Date() } },
    data: { creditsUsed: { increment: 1 } },
  });
  return change.count === 1;
}

export function saveInvitation(db: PrismaClient, input: {
  organizerId: string; festivalId: string; projectId: string; creatorId: string; discountPercent: number;
}) {
  return db.$transaction(async (tx) => {
    // Serialize this organizer's balance check and the first insert together.
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${input.organizerId} FOR UPDATE`;
    const { festivalId, projectId, organizerId, discountPercent } = input;
    const where = { festivalId_projectId: { festivalId, projectId } };
    const prior = await tx.festivalInvite.findUnique({ where });
    if (prior) {
      if (prior.organizerId !== organizerId || prior.creatorId !== input.creatorId) return null;
      if (prior.status === "active" && Number(prior.discountPercent) === discountPercent) {
        return { invite: prior, changed: false };
      }
      const invite = await tx.festivalInvite.update({ where, data: { discountPercent, status: "active", usedAt: null } });
      return { invite, changed: true };
    }
    if (!await consumeCredit(tx, organizerId)) return null;
    const invite = await tx.festivalInvite.create({ data: input });
    return { invite, changed: true };
  });
}

// Purchases a Submitter Invite Credit pack — mirrors purchaseMembership()'s
// wallet-debt-if-outstanding-balance guard and ledger update exactly (see
// src/lib/server/membership-actions.ts), just without a subscription/plan
// change since credits are an addon anyone can buy on top of any membership.
// Recomputes what purchaseInviteCredits() would charge for this pack, so a
// PayPal order can be priced up front and later verified against it.
// Pack prices are stored in USD. `requestedCurrency` is the buyer's detected
// region currency (from /api/v1/currency/context) — it's re-validated here and
// the amount re-priced server-side at our own rate, never trusted from the
// client. If the currency isn't supported or no live rate is available it falls
// back to USD, so a failed lookup can never produce a wrong (e.g. 1:1) charge.
async function resolveChargeCurrency(requestedCurrency?: string, gateway?: string) {
  // PayPal always settles in USD (see src/lib/payment-currency.ts).
  const requested = currencyForGateway(requestedCurrency?.toUpperCase() ?? "USD", gateway);
  if (!requested || requested === "USD" || !isSupportedCurrency(requested)) return { currency: "USD", rate: 1 };
  const rate = await getExchangeRate("USD", requested);
  return rate && rate > 0 ? { currency: requested, rate } : { currency: "USD", rate: 1 };
}

// Recomputes what purchaseInviteCredits() would charge for this pack, so a
// PayPal/Razorpay order can be priced up front and later verified against it.
// `amount`/`currency` are what the gateway charges (region currency);
// `amountUsd` is the pack's USD value.
export async function previewInviteCreditCharge(input: { credits: number; billing: InviteBilling }, requestedCurrency?: string, gateway?: "razorpay" | "paypal") {
  const plans = await getInviteCreditPlans();
  const plan = plans.find((p) => p.credits === input.credits);
  if (!plan) {
    throw new InviteCreditActionError(400, "INVALID_PLAN", "That credit pack is no longer available.");
  }
  const amountUsd = input.billing === "annual" ? plan.annualPrice : plan.monthlyPrice;
  const { currency, rate } = await resolveChargeCurrency(requestedCurrency, gateway);
  const amount = Math.round(amountUsd * rate * 100) / 100;
  return { amount, amountUsd, currency, rate };
}

export async function purchaseInviteCredits(
  organizerId: string,
  input: {
    credits: number;
    billing: InviteBilling;
    paidVia: InvitePaidVia;
    paypalOrderId?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    // The buyer's region currency — only honored for a real gateway charge;
    // Pay Later stays USD (the wallet debt ledger is USD).
    currency?: string;
  },
) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: organizerId }, select: { id: true, name: true, email: true, organizerWalletDebt: true } });
  const existingDebt = Number(user.organizerWalletDebt);
  if (input.paidVia === "wallet" && existingDebt > 0) {
    throw new InviteCreditActionError(
      409,
      "OUTSTANDING_BALANCE",
      "Clear your outstanding wallet balance with a real payment method before choosing Pay Later again.",
    );
  }

  const plans = await getInviteCreditPlans();
  const plan = plans.find((p) => p.credits === input.credits);
  if (!plan) {
    throw new InviteCreditActionError(400, "INVALID_PLAN", "That credit pack is no longer available.");
  }
  const amount = input.billing === "annual" ? plan.annualPrice : plan.monthlyPrice;
  const gatewayPayment = input.paidVia === "paypal" || input.paidVia === "razorpay";
  const { currency, rate } = gatewayPayment ? await resolveChargeCurrency(input.currency, input.paidVia) : { currency: "USD", rate: 1 };
  const chargedAmount = Math.round(amount * rate * 100) / 100;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + INVITE_WINDOW_DAYS[input.billing] * 24 * 60 * 60 * 1000);

  let paypalCaptureId: string | null = null;
  let razorpayPaymentId: string | null = null;
  if (input.paidVia === "paypal") {
    if (!input.paypalOrderId) {
      throw new InviteCreditActionError(400, "MISSING_PAYPAL_ORDER", "Missing PayPal order reference.");
    }
    try {
      const captured = await capturePayPalOrder(input.paypalOrderId);
      assertPayPalAmountMatches(captured, chargedAmount, currency);
      paypalCaptureId = captured.captureId;
    } catch (err) {
      if (err instanceof PayPalError) throw new InviteCreditActionError(err.status, "PAYPAL_ERROR", err.message);
      throw err;
    }
  } else if (input.paidVia === "razorpay") {
    try {
      const { orderId, paymentId } = assertRazorpayPayment({
        orderId: input.razorpayOrderId,
        paymentId: input.razorpayPaymentId,
        signature: input.razorpaySignature,
      });
      await confirmRazorpayCapture(orderId, paymentId, chargedAmount, currency);
      razorpayPaymentId = paymentId;
    } catch (err) {
      if (err instanceof RazorpayError) throw new InviteCreditActionError(err.status, "RAZORPAY_ERROR", err.message);
      throw err;
    }
  }

  // Idempotency: a double-click, or a client retry after a lost response,
  // would otherwise re-verify (harmlessly) and double-grant credits for one
  // real charge. If this exact payment already backs a purchase, return it
  // as-is instead of purchasing again.
  if (paypalCaptureId || razorpayPaymentId) {
    const already = await prisma.inviteCreditPurchase.findFirst({
      where: paypalCaptureId ? { paypalCaptureId } : { razorpayPaymentId },
    });
    if (already) return already;
  }

  let purchase;
  try {
    purchase = await prisma.$transaction(async (tx) => {
      if (input.paidVia === "wallet") {
        await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${organizerId} FOR UPDATE`;
        const lockedUser = await tx.user.findUniqueOrThrow({ where: { id: organizerId }, select: { organizerWalletDebt: true } });
        if (Number(lockedUser.organizerWalletDebt) > 0) {
          throw new InviteCreditActionError(
            409,
            "OUTSTANDING_BALANCE",
            "Clear your outstanding wallet balance with a real payment method before choosing Pay Later again.",
          );
        }
      }
      const created = await tx.inviteCreditPurchase.create({
        data: {
          organizerId,
          credits: input.credits,
          source: "purchase",
          billing: input.billing,
          amount,
          currency,
          chargedAmount,
          paidVia: input.paidVia,
          purchasedAt: now,
          expiresAt,
          paypalOrderId: input.paidVia === "paypal" ? input.paypalOrderId : null,
          paypalCaptureId,
          razorpayOrderId: input.paidVia === "razorpay" ? input.razorpayOrderId : null,
          razorpayPaymentId,
        },
      });
      if (input.paidVia === "wallet") {
        await tx.user.update({
          where: { id: organizerId },
          data: { organizerWalletDebt: { increment: Math.round(amount * 100) / 100 } },
        });
      }
      await logActivity(tx, {
        action: "invite_credits.purchase",
        actor: { id: user.id, role: "organizer", name: user.name, email: user.email },
        entityType: "InviteCreditPurchase",
        entityId: created.id,
        summary: `${user.name || user.email} purchased ${input.credits} submitter invite credits (${input.billing}, ${input.paidVia}, ${formatMoney(chargedAmount, currency)}${currency !== "USD" ? ` ≈ $${amount.toFixed(2)}` : ""}).`,
        metadata: { credits: input.credits, billing: input.billing, paidVia: input.paidVia, amount, currency, chargedAmount },
      });
      return created;
    });
  } catch (err) {
    // Backstop for the narrow race the pre-check above can't catch — the
    // unique constraint is what actually settles it; the loser lands here
    // and gets the winner's row instead of erroring.
    if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002" && (paypalCaptureId || razorpayPaymentId)) {
      const already = await prisma.inviteCreditPurchase.findFirst({
        where: paypalCaptureId ? { paypalCaptureId } : { razorpayPaymentId },
      });
      if (already) return already;
    }
    throw err;
  }

  await sendInviteCreditPurchaseEmail(user, purchase);
  return purchase;
}

async function sendInviteCreditPurchaseEmail(user: Pick<User, "id" | "name" | "email">, purchase: InviteCreditPurchase) {
  const manageUrl = `${getSiteUrl()}/organizer-dashboard?section=upgrade`;
  const html = inviteCreditPurchaseEmail({
    name: user.name,
    credits: purchase.credits,
    amount: Number(purchase.amount),
    chargedAmount: purchase.chargedAmount == null ? undefined : Number(purchase.chargedAmount),
    currency: purchase.currency,
    paidVia: purchase.paidVia as InvitePaidVia,
    purchasedDateLabel: fmtDate(purchase.purchasedAt),
    expiresDateLabel: fmtDate(purchase.expiresAt),
    manageUrl,
  });
  await sendEmail({
    to: user.email,
    subject: `${purchase.credits} Submitter Invite Credits Added`,
    html,
  }).catch((err) => console.error("Failed to send invite credit purchase email", err));

  await createNotification(prisma, {
    userId: user.id,
    source: "System",
    title: "Submitter Invite Credits Added",
    body: `${purchase.credits} Submitter Invite Credits are ready to use — valid until ${fmtDate(purchase.expiresAt)}.`,
    link: manageUrl,
    audience: "organizer",
  }).catch((err) => console.error("Failed to create invite credit purchase notification", err));
}
