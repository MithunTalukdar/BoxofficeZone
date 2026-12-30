import { planLabel, fullCommitmentAmount, type PlanId, type Billing } from "@/lib/membership";
import { getMembershipPricing } from "@/lib/server/pricing";
import { buildMembershipInvoicePdf } from "@/lib/server/membership-invoice-pdf";
import type { MembershipSubscription, User } from "@/generated/prisma/client";

const ROLE_LABEL = { creator: "Creator", organizer: "Organizer" } as const;
const PAYMENT_LABEL = { wallet: "Wallet (Pay Later)", razorpay: "Razorpay", paypal: "PayPal" } as const;

export function invoiceNumberFor(sub: Pick<MembershipSubscription, "id">): string {
  return `INV-${sub.id.slice(-8).toUpperCase()}`;
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export async function buildInvoiceBufferForSubscription(user: Pick<User, "name" | "email">, sub: MembershipSubscription): Promise<Buffer> {
  const role = sub.role as "creator" | "organizer";
  const planName = planLabel(sub.planId as PlanId);
  const billing = sub.billing as Billing;
  const amount = Number(sub.amount);
  // The stored `amount` is already net of any coupon — recompute the
  // pre-discount subtotal from the plan's list price so the invoice can show
  // the discount line, same as the ticket invoice does.
  const subtotal = fullCommitmentAmount(sub.planId as PlanId, billing, await getMembershipPricing(role));
  const discountAmount = Math.round((subtotal - amount) * 100) / 100;

  return buildMembershipInvoicePdf({
    invoiceNumber: invoiceNumberFor(sub),
    role: ROLE_LABEL[role],
    planName,
    billing,
    paymentMethod: PAYMENT_LABEL[sub.paidVia as "wallet" | "razorpay" | "paypal"],
    buyerName: user.name,
    buyerEmail: user.email,
    purchaseDateLabel: fmtDate(sub.purchasedAt),
    expiresDateLabel: fmtDate(sub.expiresAt),
    subtotal,
    discount: sub.couponCode && discountAmount > 0 ? { code: sub.couponCode, amount: discountAmount } : undefined,
    amountPaid: amount,
    paidToday: sub.paidVia !== "wallet",
  });
}
