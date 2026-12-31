import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma, auth } from "@/lib/auth";
import { requireCreator, requireCreatorAccess } from "@/lib/creator-auth";
import { requireOrganizer, getOrganizerFestival } from "@/lib/organizer-auth";
import { getSiteUrl } from "@/lib/site-url";
import { parseCurrencyCode } from "@/lib/currency";
import { computeCheckoutTotals, TicketPricingError } from "@/lib/server/ticket-pricing";
import { cartHash, requireBuyer, ticketLines, verifyAvailability } from "@/lib/server/ticket-checkout";
import { estimateSubmissionCartTotal, SubmissionPricingError } from "@/lib/server/submission-pricing";
import { resolveSubmissionProtection } from "@/lib/server/submission-protection";
import { assertDonatable, convertDonationAmount, DonationActionError } from "@/lib/server/festival-donations";
import { previewMembershipCharge, MembershipActionError } from "@/lib/server/membership-actions";
import { previewInviteCreditCharge, InviteCreditActionError } from "@/lib/server/inviteCredits";
import { getMembershipPricing, getStreamingPlanPricing } from "@/lib/server/pricing";
import { previewPrizePayment, PrizeAwardError } from "@/lib/server/creator-earnings";
import { computeMarketingTotal, previewMarketingGatewayAmount, MarketingCheckoutError } from "@/lib/server/marketing-checkout";
import { createStripeCheckoutSession, isStripeConfigured, StripeError } from "@/lib/stripe";
import { createCashfreeOrder, isCashfreeConfigured, CashfreeError } from "@/lib/cashfree";
import {
  createIntentId,
  savePaymentIntent,
  type CheckoutFlowType,
  type ExtraGatewayName,
} from "@/lib/server/payment-gateway-ledger";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

const baseSchema = z.object({
  flow: z.enum([
    "ticket",
    "submission",
    "donation",
    "creator_membership",
    "organizer_membership",
    "invite_credits",
    "streaming_plan",
    "award_prize",
    "marketing",
    "workshop",
  ]),
  gateway: z.enum(["stripe", "cashfree", "card"]),
  returnPath: z.string().trim().max(300).optional(),
  payload: z.record(z.string(), z.unknown()),
});

function sanitizeReturnPath(raw: string | undefined, fallback: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}

async function resolveOrigin(request: Request): Promise<string> {
  const h = await headers();
  const originHeader = request.headers.get("origin") || h.get("origin");
  if (originHeader && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(originHeader)) {
    return originHeader;
  }
  return getSiteUrl();
}

function chooseProcessor(requested: ExtraGatewayName): { processor: "stripe" | "cashfree" } | NextResponse {
  if (requested === "stripe") {
    if (!isStripeConfigured()) {
      return NextResponse.json(
        {
          error: {
            code: "STRIPE_NOT_CONFIGURED",
            message: "Stripe is not configured on the server yet. Add STRIPE_SECRET_KEY in .env.local to accept Stripe payments.",
          },
        },
        { status: 503, headers: NO_STORE },
      );
    }
    return { processor: "stripe" };
  }
  if (requested === "cashfree") {
    if (!isCashfreeConfigured()) {
      return NextResponse.json(
        {
          error: {
            code: "CASHFREE_NOT_CONFIGURED",
            message: "Cashfree is not configured on the server yet. Add CASHFREE_APP_ID and CASHFREE_SECRET_KEY in .env.local to accept Cashfree payments.",
          },
        },
        { status: 503, headers: NO_STORE },
      );
    }
    return { processor: "cashfree" };
  }
  // Credit / Debit Card: prefer Stripe → Cashfree → fallback hint to Razorpay.
  if (isStripeConfigured()) return { processor: "stripe" };
  if (isCashfreeConfigured()) return { processor: "cashfree" };
  if (process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim()) {
    return NextResponse.json(
      {
        error: {
          code: "USE_RAZORPAY_FALLBACK",
          message: "Use Razorpay hosted checkout for Credit/Debit Card payments.",
        },
      },
      { status: 422, headers: NO_STORE },
    );
  }
  return NextResponse.json(
    {
      error: {
        code: "CARD_NOT_CONFIGURED",
        message: "Credit/Debit Card checkout requires Stripe, Cashfree, or Razorpay API keys configured in .env.local.",
      },
    },
    { status: 503, headers: NO_STORE },
  );
}

export async function POST(request: Request) {
  const parsed = baseSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid payment intent request.", details: parsed.error.issues } },
      { status: 400, headers: NO_STORE },
    );
  }

  const { flow, gateway, payload } = parsed.data;
  const chosen = chooseProcessor(gateway);
  if (chosen instanceof NextResponse) return chosen;
  const { processor } = chosen;

  const origin = await resolveOrigin(request);
  const intentId = createIntentId();

  let amount = 0;
  let currency = "USD";
  let productName = "BoxOfficeZone Payment";
  let userId: string | null = null;
  let customerEmail = "guest@boxofficezone.com";
  let customerName = "BoxOfficeZone Customer";
  let customerPhone = "";
  let defaultReturnPath = "/";
  let storedPayload: Record<string, unknown> = {};

  try {
    switch (flow) {
      case "ticket": {
        const schema = z.object({
          festivalId: z.string().min(1),
          buyerName: z.string().min(1),
          buyerEmail: z.string().email(),
          buyerPhone: z.string().optional(),
          customAnswers: z.record(z.string(), z.unknown()).nullable().optional(),
          discountCode: z.string().optional(),
          ticketProtection: z.boolean().optional(),
          checkoutCurrency: z.string().length(3).optional(),
          holdId: z.string().uuid().optional(),
          tickets: ticketLines,
        });
        const cart = schema.parse(payload);
        if (!cart.holdId) await requireBuyer(cart.buyerEmail);
        const totals = await computeCheckoutTotals(prisma, cart, cart.checkoutCurrency || "USD");
        await verifyAvailability(cart);
        amount = totals.grandTotal;
        currency = totals.currency;
        customerEmail = cart.buyerEmail;
        customerName = cart.buyerName;
        customerPhone = cart.buyerPhone ?? "";
        productName = "BoxOfficeZone Event Tickets";
        defaultReturnPath = "/festivals";
        storedPayload = { ...cart, exchangeRate: totals.rate };
        break;
      }

      case "submission": {
        const { creatorId, isTeamMember, creator, error } = await requireCreatorAccess("submissions", "manage");
        if (error) return error;
        const schema = z.object({
          items: z.array(
            z.object({
              projectId: z.string().min(1),
              festivalId: z.string().min(1),
              categoryId: z.string().min(1),
              deadlineId: z.string().optional(),
              categoryPassword: z.string().optional(),
              studentIdImage: z.string().optional(),
              tier: z.enum(["Standard", "Pro", "Premium"]).optional().default("Standard"),
              asStudent: z.boolean().optional().default(false),
              discountCode: z.string().optional(),
              applyInvitationDiscount: z.boolean().optional().default(false),
            }),
          ).min(1),
          currency: z.string().length(3).optional(),
          membershipUpgrade: z.object({ tier: z.enum(["Pro", "Premium"]) }).optional(),
          protection: z.boolean().optional().default(false),
        });
        const d = schema.parse(payload);
        if (isTeamMember && d.membershipUpgrade) {
          return NextResponse.json({ error: { code: "FORBIDDEN", message: "Only the account owner can upgrade the plan." } }, { status: 403, headers: NO_STORE });
        }
        const upgradeTier = d.membershipUpgrade?.tier ?? null;
        const creatorPricing = upgradeTier ? await getMembershipPricing("creator") : null;
        const upgradeUsd = upgradeTier && creatorPricing ? creatorPricing[upgradeTier.toLowerCase() as "pro" | "premium"].monthly : 0;
        const protectionPlan = await resolveSubmissionProtection(prisma, creatorId!, { requested: d.protection, upgradeTier });
        const priced = await estimateSubmissionCartTotal(prisma, creatorId!, d.items, d.currency || "USD", upgradeUsd, protectionPlan.chargePct);
        amount = priced.total;
        currency = priced.currency;
        userId = creatorId!;
        customerEmail = creator!.email;
        customerName = creator!.name;
        productName = `BoxOfficeZone Submission (${d.items.length})`;
        defaultReturnPath = "/creator-dashboard?section=submissions";
        storedPayload = {
          upgradeTier,
          items: priced.priced.map((x) => ({
            projectId: x.item.projectId,
            festivalId: x.item.festivalId,
            categoryId: x.item.categoryId,
            tier: x.item.tier,
            expectedFee: x.fee,
            protection: protectionPlan.covered,
          })),
        };
        break;
      }

      case "donation": {
        const schema = z.object({
          festivalId: z.string().min(1),
          amount: z.number().positive().max(1_000_000),
          donorName: z.string().optional(),
          donorEmail: z.string().email().optional().or(z.literal("")),
          message: z.string().max(1000).optional(),
          checkoutCurrency: z.string().length(3).optional(),
        });
        const d = schema.parse(payload);
        const session = await auth.api.getSession({ headers: await headers() });
        const festival = await assertDonatable(d.festivalId, d.amount);
        const nativeCurrency = parseCurrencyCode(festival.currency);
        const targetCurrency = (d.checkoutCurrency || nativeCurrency).toUpperCase();
        amount = await convertDonationAmount(d.amount, nativeCurrency, targetCurrency);
        currency = targetCurrency;
        userId = session?.user?.id ?? null;
        customerEmail = d.donorEmail || session?.user?.email || "donor@boxofficezone.com";
        customerName = d.donorName || session?.user?.name || "Supporter";
        productName = `Donation — ${festival.name}`;
        defaultReturnPath = `/festivals/${festival.slug}`;
        storedPayload = {
          festivalId: d.festivalId,
          nativeAmount: d.amount,
          donorName: d.donorName || session?.user?.name || null,
          donorEmail: d.donorEmail || session?.user?.email || null,
          message: d.message || null,
        };
        break;
      }

      case "creator_membership":
      case "organizer_membership": {
        const isCreator = flow === "creator_membership";
        const authRes = isCreator ? await requireCreator() : await requireOrganizer();
        if (authRes.error) return authRes.error;
        const schema = z.object({
          planId: z.enum(["pro", "premium"]),
          billing: z.enum(["monthly", "annual"]),
          couponCode: z.string().optional(),
          currency: z.string().length(3).optional(),
        });
        const d = schema.parse(payload);
        const role = isCreator ? "creator" : "organizer";
        const quote = await previewMembershipCharge(authRes.session!.user.id, role, d, d.currency || "USD");
        amount = quote.amount;
        currency = quote.currency;
        userId = authRes.session!.user.id;
        customerEmail = authRes.session!.user.email;
        customerName = authRes.session!.user.name;
        productName = `BoxOfficeZone ${d.planId.toUpperCase()} (${d.billing})`;
        defaultReturnPath = isCreator ? "/creator-dashboard?section=upgrade" : "/organizer-dashboard?section=upgrade";
        storedPayload = d;
        break;
      }

      case "invite_credits": {
        const { session, error } = await requireOrganizer();
        if (error) return error;
        const schema = z.object({
          credits: z.number().int().positive(),
          billing: z.enum(["monthly", "annual"]),
          currency: z.string().length(3).optional(),
        });
        const d = schema.parse(payload);
        const quote = await previewInviteCreditCharge(d, d.currency || "USD", processor === "cashfree" ? "razorpay" : "paypal");
        amount = quote.amount;
        currency = quote.currency;
        userId = session!.user.id;
        customerEmail = session!.user.email;
        customerName = session!.user.name;
        productName = `${d.credits} Submitter Invite Credits`;
        defaultReturnPath = "/organizer-dashboard?section=upgrade";
        storedPayload = d;
        break;
      }

      case "streaming_plan": {
        const { session, error } = await requireOrganizer();
        if (error) return error;
        const schema = z.object({ planId: z.enum(["basic", "standard", "premium"]) });
        const d = schema.parse(payload);
        const plan = (await getStreamingPlanPricing())[d.planId];
        amount = plan.price;
        currency = "USD";
        userId = session!.user.id;
        customerEmail = session!.user.email;
        customerName = session!.user.name;
        productName = `Streaming Plan — ${plan.name}`;
        defaultReturnPath = "/organizer-dashboard?section=manage-festivals";
        storedPayload = d;
        break;
      }

      case "award_prize": {
        const { session, error } = await requireOrganizer();
        if (error) return error;
        const schema = z.object({
          submissionId: z.string().min(1),
          amount: z.number().positive().max(1_000_000),
          selectionStatus: z.enum(["Award/Prize Winner", "Winner"]),
        });
        const d = schema.parse(payload);
        const quote = await previewPrizePayment(session!.user.id, d.submissionId, d.amount);
        amount = quote.remaining;
        currency = quote.currency;
        userId = session!.user.id;
        customerEmail = session!.user.email;
        customerName = session!.user.name;
        productName = `Festival Prize Award`;
        defaultReturnPath = "/organizer-dashboard?section=submissions";
        storedPayload = { submissionId: d.submissionId, prizeAmount: d.amount, selectionStatus: d.selectionStatus };
        break;
      }

      case "marketing": {
        const { session, creatorId, creator, error } = await requireCreatorAccess("marketing", "manage");
        if (error) return error;
        const schema = z.object({
          serviceId: z.string().min(1),
          role: z.enum(["creator", "organizer"]),
          tierKey: z.string().min(1),
          unit: z.enum(["day", "week", "month"]),
          date: z.string().min(1),
          currency: z.string().length(3).optional(),
          projectId: z.string().optional(),
        });
        const d = schema.parse(payload);
        const actingId = d.role === "creator" ? creatorId! : session!.user.id;
        let festivalId: string | null = null;
        if (d.role === "organizer") {
          const fest = await getOrganizerFestival(actingId);
          festivalId = fest?.id ?? null;
        }
        const checkout = await computeMarketingTotal(actingId, d.role, d, d.currency || "USD");
        const { remaining } = await previewMarketingGatewayAmount(actingId, d.role, checkout.total, checkout.currency);
        amount = remaining;
        currency = checkout.currency;
        userId = actingId;
        customerEmail = d.role === "creator" ? creator!.email : session!.user.email;
        customerName = d.role === "creator" ? creator!.name : session!.user.name;
        productName = `Marketing: ${checkout.service.title}`;
        defaultReturnPath = d.role === "creator" ? "/creator-dashboard?section=marketing" : "/organizer-dashboard?section=marketing";
        storedPayload = { ...d, festivalId };
        break;
      }

      case "workshop": {
        const schema = z.object({ ticketCode: z.string().trim().min(4).max(40) });
        const d = schema.parse(payload);
        const booking = await prisma.workshopBooking.findUnique({
          where: { ticketCode: d.ticketCode.toUpperCase() },
          include: { workshop: { select: { title: true, slug: true } } },
        });
        if (!booking) {
          return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop booking not found." } }, { status: 404, headers: NO_STORE });
        }
        amount = Number(booking.totalAmount);
        currency = booking.currency;
        userId = booking.userId;
        customerEmail = booking.attendeeEmail;
        customerName = booking.attendeeName;
        customerPhone = booking.attendeePhone ?? "";
        productName = `Workshop: ${booking.workshop.title}`;
        defaultReturnPath = `/workshops/${booking.workshop.slug}`;
        storedPayload = { ticketCode: booking.ticketCode };
        break;
      }
    }
  } catch (err) {
    if (
      err instanceof TicketPricingError ||
      err instanceof SubmissionPricingError ||
      err instanceof DonationActionError ||
      err instanceof MembershipActionError ||
      err instanceof InviteCreditActionError ||
      err instanceof PrizeAwardError ||
      err instanceof MarketingCheckoutError
    ) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status, headers: NO_STORE });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid checkout fields.", details: err.issues } }, { status: 400, headers: NO_STORE });
    }
    throw err;
  }

  if (!(amount > 0)) {
    return NextResponse.json({ error: { code: "NOTHING_TO_PAY", message: "Nothing to charge for this order." } }, { status: 400, headers: NO_STORE });
  }

  const returnPath = sanitizeReturnPath(parsed.data.returnPath, defaultReturnPath);
  const cardOnly = gateway === "card";

  try {
    if (processor === "stripe") {
      const successUrl = `${origin}/payment/return?gateway=${gateway}&processor=stripe&intent=${encodeURIComponent(intentId)}&session_id={CHECKOUT_SESSION_ID}`;
      const cancelUrl = `${origin}${returnPath}${returnPath.includes("?") ? "&" : "?"}payment=cancelled`;
      const session = await createStripeCheckoutSession({
        amount,
        currency,
        productName,
        customerEmail,
        successUrl,
        cancelUrl,
        cardOnly,
        clientReferenceId: intentId,
        metadata: { bozIntentId: intentId, bozFlow: flow, bozGateway: gateway },
      });

      await savePaymentIntent({
        id: intentId,
        flow: flow as CheckoutFlowType,
        requestedGateway: gateway,
        processor: "stripe",
        orderId: session.sessionId,
        amount,
        currency,
        userId,
        customerEmail,
        returnPath,
        payload: storedPayload,
        status: "pending",
        createdAt: new Date().toISOString(),
      });

      if (flow === "ticket") {
        await prisma.ticketCheckout.create({
          data: {
            gateway,
            orderId: session.sessionId,
            cartHash: cartHash(storedPayload as never),
            amount,
            currency,
            exchangeRate: Number(storedPayload.exchangeRate ?? 1),
          },
        }).catch(() => {});
      }

      return NextResponse.json(
        {
          data: {
            intentId,
            processor: "stripe",
            gateway,
            sessionId: session.sessionId,
            url: session.url,
            amount,
            currency,
          },
        },
        { headers: NO_STORE },
      );
    }

    // Cashfree PG Order
    const cfReturnUrl = `${origin}/payment/return?gateway=${gateway}&processor=cashfree&intent=${encodeURIComponent(intentId)}&order_id={order_id}`;
    const cfNotifyUrl = `${getSiteUrl()}/api/v1/webhooks/cashfree`;
    const order = await createCashfreeOrder({
      orderId: intentId,
      amount,
      currency,
      customerId: userId || customerEmail,
      customerEmail,
      customerPhone,
      customerName,
      returnUrl: cfReturnUrl,
      notifyUrl: /^https:\/\//i.test(cfNotifyUrl) ? cfNotifyUrl : undefined,
      orderNote: productName,
      cardOnly,
    });

    await savePaymentIntent({
      id: intentId,
      flow: flow as CheckoutFlowType,
      requestedGateway: gateway,
      processor: "cashfree",
      orderId: order.orderId,
      amount: order.amount,
      currency: order.currency,
      userId,
      customerEmail,
      returnPath,
      payload: storedPayload,
      status: "pending",
      createdAt: new Date().toISOString(),
    });

    if (flow === "ticket") {
      await prisma.ticketCheckout.create({
        data: {
          gateway,
          orderId: order.orderId,
          cartHash: cartHash(storedPayload as never),
          amount: order.amount,
          currency: order.currency,
          exchangeRate: Number(storedPayload.exchangeRate ?? 1),
        },
      }).catch(() => {});
    }

    return NextResponse.json(
      {
        data: {
          intentId,
          processor: "cashfree",
          gateway,
          orderId: order.orderId,
          paymentSessionId: order.paymentSessionId,
          environment: order.environment,
          amount: order.amount,
          currency: order.currency,
        },
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    if (err instanceof StripeError) {
      return NextResponse.json({ error: { code: "STRIPE_ERROR", message: err.message } }, { status: err.status, headers: NO_STORE });
    }
    if (err instanceof CashfreeError) {
      return NextResponse.json({ error: { code: "CASHFREE_ERROR", message: err.message } }, { status: err.status, headers: NO_STORE });
    }
    throw err;
  }
}
