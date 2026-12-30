import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { createRazorpayOrder, RazorpayError } from "@/lib/razorpay";
import { CURRENCY_SYMBOLS } from "@/lib/currency";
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
  // The visitor's regional currency the submission checkout displayed/charges
  // in — the festival prices in its own currency, converted server-side (same
  // as the ticket checkout). Falls back to USD if missing/unsupported.
  currency: z.string().length(3).optional(),
  membershipUpgrade: z.object({ tier: z.enum(["Pro", "Premium"]) }).optional(),
  // The creator opted into the paid Submission Protection add-on. Only a request —
  // the rate and Premium's free coverage are resolved server-side.
  protection: z.boolean().optional().default(false),
});

// The submission checkout can bundle several categories/festivals in one
// payment — unlike a single-item order there's no one server-priced row to
// recompute against later, so the total this opens the Razorpay order for is
// itself computed here, server-side, from the cart's real line items (never
// trusted from the client). Each line is also recorded as a claim ticket
// (SubmissionPaymentBatchItem) that POST /api/v1/submissions must atomically
// consume before it will treat this order as paying for that category — see
// that route and src/lib/server/submission-pricing.ts.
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

  const currency = parsed.data.currency?.toUpperCase();
  const orderCurrency = currency && CURRENCY_SYMBOLS[currency] ? currency : "USD";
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
    const order = await createRazorpayOrder(priced.total, priced.currency, { receipt: `submission_${Date.now()}` });
    await prisma.submissionPaymentBatch.create({
      data: {
        creatorId: creatorId!,
        gateway: "razorpay",
        orderId: order.orderId,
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
    return NextResponse.json({ data: order });
  } catch (err) {
    if (err instanceof RazorpayError) {
      return NextResponse.json({ error: { code: "RAZORPAY_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
