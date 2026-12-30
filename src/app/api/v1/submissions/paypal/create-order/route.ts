import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { createPayPalOrder, PayPalError } from "@/lib/paypal";
import { getMembershipPricing } from "@/lib/server/pricing";
import { estimateSubmissionCartTotal, SubmissionPricingError } from "@/lib/server/submission-pricing";
import { resolveSubmissionProtection } from "@/lib/server/submission-protection";

const cartItemSchema = z.object({
  projectId: z.string().min(1),
  festivalId: z.string().min(1),
  categoryId: z.string().min(1),
  // Which round of this category the submitter picked — a category can price
  // each deadline differently (CategoryDeadlinePrice). Omitted, the category's
  // flat fee is used, same as before per-deadline pricing existed.
  deadlineId: z.string().optional(),
  categoryPassword: z.string().optional(),
  studentIdImage: z.string().optional(),
  tier: z.enum(["Standard", "Pro", "Premium"]).optional().default("Standard"),
  asStudent: z.boolean().optional().default(false),
  discountCode: z.string().optional(),
  applyInvitationDiscount: z.boolean().optional().default(false),
});

const bodySchema = z.object({
  items: z.array(cartItemSchema).min(1),
  currency: z.string().length(3).optional(),
  membershipUpgrade: z.object({ tier: z.enum(["Pro", "Premium"]) }).optional(),
  // The creator opted into the paid Submission Protection add-on. Only a request —
  // the rate and Premium's free coverage are resolved server-side.
  protection: z.boolean().optional().default(false),
});

// PayPal counterpart to submissions/razorpay/create-order/route.ts — same
// server-side cart pricing and same SubmissionPaymentBatch claim-ticket
// bookkeeping documented there.
export async function POST(request: Request) {
  const { creatorId, isTeamMember, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  // PayPal always settles in USD (see src/lib/payment-currency.ts) — whatever currency the buyer browsed in.
  const orderCurrency = "USD";
  const upgradeTier = parsed.data.membershipUpgrade?.tier;
  const creatorPricing = upgradeTier ? await getMembershipPricing("creator") : null;
  const membershipUpgradeUsd = upgradeTier && creatorPricing ? creatorPricing[upgradeTier.toLowerCase() as "pro" | "premium"].monthly : 0;

  if (isTeamMember && parsed.data.membershipUpgrade) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Only the account owner can upgrade the plan." } }, { status: 403 });
  }
  const creator = await prisma.user.findUniqueOrThrow({ where: { id: creatorId! }, select: { creatorMembership: true } });
  const level = creator.creatorMembership === "premium" ? 2 : creator.creatorMembership === "pro" ? 1 : 0;
  const upgrade = parsed.data.membershipUpgrade?.tier;
  const available = Math.max(level, upgrade === "Premium" ? 2 : upgrade === "Pro" ? 1 : 0);
  if (parsed.data.items.some((item) => !item.asStudent && (item.tier === "Premium" ? 2 : item.tier === "Pro" ? 1 : 0) > available)) {
    return NextResponse.json({ error: { code: "PLAN_REQUIRED", message: "Select your current membership or include the upgrade." } }, { status: 403 });
  }

  const protectionPlan = await resolveSubmissionProtection(prisma, creatorId!, {
    requested: parsed.data.protection,
    upgradeTier: parsed.data.membershipUpgrade?.tier ?? null,
  });

  let priced;
  try {
    priced = await estimateSubmissionCartTotal(prisma, creatorId!, parsed.data.items, orderCurrency, membershipUpgradeUsd, protectionPlan.chargePct);
  } catch (err) {
    if (err instanceof SubmissionPricingError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }

  if (priced.total <= 0) {
    return NextResponse.json({ error: { code: "NOTHING_TO_PAY", message: "This order doesn't require payment." } }, { status: 400 });
  }

  try {
    const { orderId } = await createPayPalOrder(priced.total, priced.currency, { description: "BoxOfficeZone festival submission" });
    await prisma.submissionPaymentBatch.create({
      data: {
        creatorId: creatorId!,
        gateway: "paypal",
        orderId,
        currency: priced.currency,
        expectedTotal: priced.total,
        upgradeTier: upgrade ?? null,
        items: {
          create: priced.priced
            .filter((p) => p.fee > 0 || !!upgrade)
            .map((p) => ({
              projectId: p.item.projectId,
              festivalId: p.item.festivalId,
              categoryId: p.item.categoryId,
              tier: p.item.tier,
              expectedFee: p.fee,
              protection: protectionPlan.covered,
            })),
        },
      },
    });
    return NextResponse.json({ data: { orderId } });
  } catch (err) {
    if (err instanceof PayPalError) {
      return NextResponse.json({ error: { code: "PAYPAL_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
