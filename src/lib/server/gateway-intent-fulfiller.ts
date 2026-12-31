// Unified server-side fulfillment for Stripe, Cashfree, and Credit/Debit Card
// checkouts across all 10 BoxOfficeZone payment flows.
// Called idempotently by POST /api/v1/payments/verify AND Stripe/Cashfree webhooks.
import { randomInt } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/auth";
import { logActivity } from "@/lib/activity-log";
import { createNotification } from "@/lib/notifications";
import { sendEmail } from "@/lib/email";
import {
  workshopBookingConfirmedEmail,
  newDonationReceivedEmail,
  donationThankYouEmail,
} from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { formatMoney, parseCurrencyCode } from "@/lib/currency";
import { getExchangeRate } from "@/lib/server/geo-currency";
import { settleOrganizerDebtFromRevenue } from "@/lib/server/organizer-wallet";
import { sendBookingConfirmationEmail } from "@/lib/server/booking-confirmation";
import { computeTicketGrandTotal, convertGrandTotal } from "@/lib/server/ticket-pricing";
import { verifyAvailability } from "@/lib/server/ticket-checkout";
import { isDiscountCodeUsable } from "@/lib/discount-code";
import { computeExpiresAt, fullCommitmentAmount, planLabel, type Billing, type MembershipRole, type PlanId } from "@/lib/membership";
import { getMembershipPricing, getStreamingPlanPricing } from "@/lib/server/pricing";
import { grantMembershipCredits, expireMembershipCredits, getInviteCreditPlans, type InviteBilling, type InviteLimitPlanId } from "@/lib/server/inviteCredits";
import { INVITE_WINDOW_DAYS } from "@/lib/invite-limits";
import { computeEndDate } from "@/lib/server/marketing-availability";
import { computeMarketingTotal, getWalletCredit } from "@/lib/server/marketing-checkout";
import { PLATFORM_FEE_RATE } from "@/lib/server/creator-earnings";
import { assertStripeSessionPaid, retrieveStripeCheckoutSession, refundStripePayment, StripeError } from "@/lib/stripe";
import { confirmCashfreeOrderPaid, refundCashfreeOrder, CashfreeError } from "@/lib/cashfree";
import {
  claimPaymentReference,
  getPaymentIntent,
  linkEntityGatewayRef,
  updatePaymentIntent,
  type StoredPaymentIntent,
} from "@/lib/server/payment-gateway-ledger";

function randomRef(prefix: string): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = prefix;
  for (let i = 0; i < 6; i++) out += chars[randomInt(chars.length)];
  return out;
}

export type VerifyResult =
  | {
      ok: true;
      data: {
        intentId: string;
        flow: StoredPaymentIntent["flow"];
        requestedGateway: StoredPaymentIntent["requestedGateway"];
        processor: "stripe" | "cashfree";
        amount: number;
        currency: string;
        paymentId: string;
        returnPath: string;
        summary: Record<string, unknown>;
      };
    }
  | { ok: false; status: number; code: string; message: string };

async function autoRefund(processor: "stripe" | "cashfree", paymentId: string, orderId: string, amount: number, currency: string, key: string) {
  if (processor === "stripe") {
    await refundStripePayment(paymentId, amount, currency, key).catch((e) => console.error("[gateway-fulfill] stripe auto-refund failed:", e));
  } else {
    await refundCashfreeOrder(orderId, amount, key, "Auto-refund: booking slot unavailable").catch((e) => console.error("[gateway-fulfill] cashfree auto-refund failed:", e));
  }
}

export async function verifyAndFulfillIntent(
  intentId: string,
  hints: { sessionId?: string; orderId?: string } = {},
): Promise<VerifyResult> {
  const intent = await getPaymentIntent(intentId);
  if (!intent) {
    return { ok: false, status: 404, code: "INTENT_NOT_FOUND", message: "Payment session expired or was not found." };
  }
  if (intent.status === "fulfilled" && intent.paymentId) {
    return {
      ok: true,
      data: {
        intentId: intent.id,
        flow: intent.flow,
        requestedGateway: intent.requestedGateway,
        processor: intent.processor,
        amount: intent.amount,
        currency: intent.currency,
        paymentId: intent.paymentId,
        returnPath: intent.returnPath,
        summary: intent.resultSummary ?? {},
      },
    };
  }

  let paymentId: string;
  try {
    if (intent.processor === "stripe") {
      const sid = hints.sessionId || intent.orderId;
      if (sid !== intent.orderId) {
        return { ok: false, status: 400, code: "SESSION_MISMATCH", message: "Stripe session does not match this payment." };
      }
      const session = await retrieveStripeCheckoutSession(sid);
      const checked = assertStripeSessionPaid(session, intent.amount, intent.currency);
      paymentId = checked.paymentId;
    } else {
      const oid = hints.orderId || intent.orderId;
      if (oid !== intent.orderId) {
        return { ok: false, status: 400, code: "ORDER_MISMATCH", message: "Cashfree order does not match this payment." };
      }
      const confirmed = await confirmCashfreeOrderPaid(oid, intent.amount, intent.currency);
      paymentId = confirmed.paymentId;
    }
  } catch (err) {
    if (err instanceof StripeError) return { ok: false, status: err.status, code: "STRIPE_ERROR", message: err.message };
    if (err instanceof CashfreeError) return { ok: false, status: err.status, code: "CASHFREE_ERROR", message: err.message };
    throw err;
  }

  // Atomic cross-DB replay lock (unique Verification.id primary key).
  const claimed = await claimPaymentReference(intent.processor, paymentId, {
    intentId: intent.id,
    flow: intent.flow,
    amount: intent.amount,
    currency: intent.currency,
  });
  if (!claimed) {
    const refreshed = await getPaymentIntent(intentId);
    if (refreshed?.status === "fulfilled" && refreshed.paymentId) {
      return {
        ok: true,
        data: {
          intentId: refreshed.id,
          flow: refreshed.flow,
          requestedGateway: refreshed.requestedGateway,
          processor: refreshed.processor,
          amount: refreshed.amount,
          currency: refreshed.currency,
          paymentId: refreshed.paymentId,
          returnPath: refreshed.returnPath,
          summary: refreshed.resultSummary ?? {},
        },
      };
    }
    return { ok: false, status: 409, code: "PAYMENT_ALREADY_USED", message: "This payment reference has already been used." };
  }

  try {
    const fulfilled = await fulfillByFlow(intent, paymentId);
    await updatePaymentIntent(intent.id, {
      status: "fulfilled",
      paymentId,
      entityType: fulfilled.entityType,
      entityId: fulfilled.entityId,
      resultSummary: fulfilled.summary,
      fulfilledAt: new Date().toISOString(),
    });
    if (fulfilled.entityId) {
      await linkEntityGatewayRef({
        gateway: intent.requestedGateway,
        processor: intent.processor,
        orderId: intent.orderId,
        paymentId,
        amount: intent.amount,
        currency: intent.currency,
        entityType: fulfilled.entityType,
        entityId: fulfilled.entityId,
        createdAt: new Date().toISOString(),
      });
    }
    return {
      ok: true,
      data: {
        intentId: intent.id,
        flow: intent.flow,
        requestedGateway: intent.requestedGateway,
        processor: intent.processor,
        amount: intent.amount,
        currency: intent.currency,
        paymentId,
        returnPath: intent.returnPath,
        summary: fulfilled.summary,
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not fulfill payment.";
    await updatePaymentIntent(intent.id, { status: "failed", paymentId, failureReason: msg }).catch(() => {});
    console.error("[gateway-fulfill] fulfillment error:", intent.flow, msg);
    return { ok: false, status: 500, code: "FULFILLMENT_ERROR", message: msg };
  }
}

async function fulfillByFlow(
  intent: StoredPaymentIntent,
  paymentId: string,
): Promise<{ entityType: string; entityId: string; summary: Record<string, unknown> }> {
  const p = intent.payload;
  const paidVia = intent.requestedGateway;

  switch (intent.flow) {
    case "workshop": {
      const ticketCode = String(p.ticketCode ?? "").toUpperCase();
      const booking = await prisma.workshopBooking.findUnique({
        where: { ticketCode },
        include: {
          workshop: { include: { provider: { select: { displayName: true } } } },
          attendees: { select: { qrCode: true } },
        },
      });
      if (!booking) throw new Error("Workshop booking not found.");
      const updated = await prisma.workshopBooking.updateMany({
        where: { id: booking.id, status: "pending_payment" },
        data: {
          status: "confirmed",
          paymentStatus: "paid",
          paymentRef: `${paidVia}:${intent.processor}:${intent.orderId}:${paymentId}`,
        },
      });
      if (updated.count === 1) {
        const ws = booking.workshop;
        await sendEmail({
          to: booking.attendeeEmail,
          subject: `Workshop Confirmed — ${ws.title} (${booking.ticketCode})`,
          html: workshopBookingConfirmedEmail({
            attendeeName: booking.attendeeName,
            workshopTitle: ws.title,
            providerName: ws.provider.displayName,
            ticketCode: booking.ticketCode,
            dateLabel: ws.startAt ? `${ws.startAt.toISOString().slice(0, 16).replace("T", " ")} UTC (${ws.timezone})` : "TBA",
            mode: ws.mode,
            venueOrNote: ws.venueName || ws.meetingLink || "Details provided by host",
            seats: booking.seats,
            totalLabel: `${intent.currency} ${intent.amount.toFixed(2)}`,
            workshopUrl: `${getSiteUrl()}/workshops/${encodeURIComponent(ws.slug)}`,
            qrCodes: booking.attendees.map((a) => a.qrCode),
          }),
        }).catch(() => {});
      }
      return {
        entityType: "WorkshopBooking",
        entityId: booking.id,
        summary: { ticketCode: booking.ticketCode, title: booking.workshop.title, status: "confirmed" },
      };
    }

    case "donation": {
      const festivalId = String(p.festivalId);
      const nativeAmount = Number(p.nativeAmount);
      const donorName = (p.donorName as string | null) ?? null;
      const donorEmail = (p.donorEmail as string | null) ?? null;
      const message = (p.message as string | null) ?? null;
      const festival = await prisma.festival.findUniqueOrThrow({ where: { id: festivalId } });
      const nativeCurrency = parseCurrencyCode(festival.currency);
      const usdRate = nativeCurrency === "USD" ? 1 : (await getExchangeRate(nativeCurrency, "USD")) ?? 1;
      const usdAmount = Math.round(nativeAmount * usdRate * 100) / 100;
      const bookingRef = randomRef("DN");

      const donation = await prisma.$transaction(async (tx) => {
        const created = await tx.donation.create({
          data: {
            festivalId,
            donorId: intent.userId,
            donorName,
            donorEmail,
            amount: nativeAmount,
            currency: nativeCurrency,
            message,
            paidVia,
            bookingRef,
          },
        });
        await settleOrganizerDebtFromRevenue(tx, festival.organizerId, usdAmount);
        await logActivity(tx, {
          action: "donation.purchase",
          actor: { id: intent.userId, role: intent.userId ? "creator" : "system", name: donorName ?? "Guest", email: donorEmail ?? undefined },
          entityType: "Donation",
          entityId: created.id,
          summary: `Donation ${bookingRef} completed via ${paidVia} (${formatMoney(intent.amount, intent.currency)}).`,
          metadata: { paidVia, processor: intent.processor, orderId: intent.orderId, paymentId },
        });
        return created;
      });

      const orgUser = await prisma.user.findUnique({ where: { id: festival.organizerId }, select: { email: true, name: true } });
      if (orgUser?.email) {
        await sendEmail({
          to: orgUser.email,
          subject: `New donation for ${festival.name} (${bookingRef})`,
          html: newDonationReceivedEmail({
            name: orgUser.name,
            festivalName: festival.name,
            donorName: donorName ?? "Anonymous",
            donorEmail,
            amount: nativeAmount,
            currency: nativeCurrency,
            gatewayLabel: paidVia.toUpperCase(),
            bookingRef,
            message,
            receivedDateLabel: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
            manageUrl: `${getSiteUrl()}/organizer-dashboard?section=transactions`,
          }),
        }).catch(() => {});
      }
      if (donorEmail) {
        await sendEmail({
          to: donorEmail,
          subject: `Thank you for supporting ${festival.name} (${bookingRef})`,
          html: donationThankYouEmail({
            donorName: donorName ?? "Supporter",
            festivalName: festival.name,
            amount: nativeAmount,
            currency: nativeCurrency,
            bookingRef,
            refundUrl: `${getSiteUrl()}/refund-request?ref=${encodeURIComponent(bookingRef)}`,
          }),
        }).catch(() => {});
      }
      return {
        entityType: "Donation",
        entityId: donation.id,
        summary: { bookingRef, festivalName: festival.name, amount: intent.amount, currency: intent.currency },
      };
    }

    case "creator_membership":
    case "organizer_membership": {
      const role: MembershipRole = intent.flow === "creator_membership" ? "creator" : "organizer";
      const userId = intent.userId!;
      const planId = p.planId as Exclude<PlanId, "free">;
      const billing = p.billing as Billing;
      const couponCode = (p.couponCode as string | undefined)?.trim().toUpperCase();
      const pricing = await getMembershipPricing(role);
      const amountUsd = fullCommitmentAmount(planId, billing, pricing);
      const now = new Date();
      const expiresAt = computeExpiresAt(now, billing);
      const field = role === "creator" ? "creatorMembership" : "organizerMembership";

      const sub = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`;
        await tx.membershipSubscription.updateMany({
          where: { userId, role, status: "active" },
          data: { status: "expired" },
        });
        const created = await tx.membershipSubscription.create({
          data: {
            userId,
            role,
            planId,
            billing,
            paidVia,
            amount: intent.amount,
            currency: intent.currency,
            couponCode: couponCode ?? null,
            status: "active",
            purchasedAt: now,
            expiresAt,
          },
        });
        await tx.user.update({ where: { id: userId }, data: { [field]: planId } });
        if (role === "organizer") {
          await tx.festival.updateMany({
            where: { organizerId: userId },
            data: { membership: planId, membershipExpiresAt: expiresAt },
          });
          await expireMembershipCredits(tx, userId);
          await grantMembershipCredits(tx, userId, planId as InviteLimitPlanId, billing, expiresAt);
        }
        if (couponCode) {
          const coupon = await tx.membershipCoupon.findUnique({ where: { code: couponCode } });
          if (coupon) {
            await tx.membershipCouponRedemption.create({ data: { couponId: coupon.id, userId, role, subscriptionId: created.id } }).catch(() => {});
            await tx.membershipCoupon.update({ where: { id: coupon.id }, data: { currentRedemptions: { increment: 1 } } }).catch(() => {});
          }
        }
        await logActivity(tx, {
          action: "membership.purchase",
          actor: { id: userId, role },
          entityType: "MembershipSubscription",
          entityId: created.id,
          summary: `Activated ${planLabel(planId)} (${billing}) via ${paidVia} (${formatMoney(intent.amount, intent.currency)}).`,
          metadata: { role, planId, billing, paidVia, processor: intent.processor, orderId: intent.orderId, paymentId, amountUsd },
        });
        return created;
      });
      await createNotification(prisma, {
        userId,
        source: "System",
        title: `${planLabel(planId)} Membership Active`,
        body: `Your ${billing} ${planLabel(planId)} plan was activated via ${paidVia.toUpperCase()}.`,
        audience: role,
      }).catch(() => {});
      return {
        entityType: "MembershipSubscription",
        entityId: sub.id,
        summary: { planId, billing, expiresAt: expiresAt.toISOString(), status: "active" },
      };
    }

    case "invite_credits": {
      const organizerId = intent.userId!;
      const credits = Number(p.credits);
      const billing = p.billing as InviteBilling;
      const plans = await getInviteCreditPlans();
      const plan = plans.find((x) => x.credits === credits);
      const amountUsd = plan ? (billing === "annual" ? plan.annualPrice : plan.monthlyPrice) : intent.amount;
      const now = new Date();
      const expiresAt = new Date(now.getTime() + INVITE_WINDOW_DAYS[billing] * 24 * 60 * 60 * 1000);
      const created = await prisma.inviteCreditPurchase.create({
        data: {
          organizerId,
          credits,
          source: "purchase",
          billing,
          amount: amountUsd,
          currency: intent.currency,
          chargedAmount: intent.amount,
          paidVia,
          purchasedAt: now,
          expiresAt,
        },
      });
      await logActivity(prisma, {
        action: "invite_credits.purchase",
        actor: { id: organizerId, role: "organizer" },
        entityType: "InviteCreditPurchase",
        entityId: created.id,
        summary: `Purchased ${credits} invite credits via ${paidVia}.`,
        metadata: { credits, billing, paidVia, processor: intent.processor, orderId: intent.orderId, paymentId },
      }).catch(() => {});
      return {
        entityType: "InviteCreditPurchase",
        entityId: created.id,
        summary: { credits, billing, expiresAt: expiresAt.toISOString() },
      };
    }

    case "streaming_plan": {
      const organizerId = intent.userId!;
      const planId = p.planId as "basic" | "standard" | "premium";
      const plan = (await getStreamingPlanPricing())[planId];
      const created = await prisma.organizerStreamingPlan.upsert({
        where: { organizerId },
        create: { organizerId, planId, storageGB: plan.storageGB, price: plan.price, paidVia },
        update: { planId, storageGB: plan.storageGB, price: plan.price, paidVia, purchasedAt: new Date() },
      });
      await logActivity(prisma, {
        action: "streaming_plan.purchase",
        actor: { id: organizerId, role: "organizer" },
        entityType: "OrganizerStreamingPlan",
        entityId: created.id,
        summary: `Purchased ${plan.name} streaming plan via ${paidVia}.`,
        metadata: { planId, paidVia, processor: intent.processor, orderId: intent.orderId, paymentId },
      }).catch(() => {});
      return {
        entityType: "OrganizerStreamingPlan",
        entityId: created.id,
        summary: { planId, storageGB: plan.storageGB, name: plan.name },
      };
    }

    case "award_prize": {
      const organizerId = intent.userId!;
      const submissionId = String(p.submissionId);
      const amount = Number(p.prizeAmount);
      const selectionStatus = String(p.selectionStatus || "Winner");
      const submission = await prisma.submission.findUniqueOrThrow({
        where: { id: submissionId },
        include: { festival: true, project: true },
      });
      const currency = parseCurrencyCode(submission.festival.currency);
      const rate = currency === "USD" ? 1 : (await getExchangeRate(currency, "USD")) ?? 1;
      const platformFee = Math.round(amount * PLATFORM_FEE_RATE * 100) / 100;
      const netAmount = Math.round((amount - platformFee) * 100) / 100;
      const netAmountUsd = Math.round(netAmount * rate * 100) / 100;
      const now = new Date();

      const earning = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${organizerId} FOR UPDATE`;
        const orgCredit = currency === "USD" ? await getWalletCredit(organizerId, "organizer") : 0;
        const walletAmount = Math.round(Math.min(orgCredit, amount) * 100) / 100;
        const gatewayAmount = Math.round((amount - walletAmount) * 100) / 100;
        const claim = await tx.submission.updateMany({
          where: { id: submissionId, organizerId, prizeCreditedAt: null, submissionStatus: { not: "Withdrawn" } },
          data: { prizeAmount: amount, prizeCurrency: currency, prizeAwardedAt: now, prizeCreditedAt: now, selectionStatus },
        });
        if (claim.count === 0) throw new Error("A prize has already been credited for this submission.");
        if (walletAmount > 0) {
          await tx.user.update({ where: { id: organizerId }, data: { organizerWalletDebt: { increment: walletAmount } } });
        }
        const created = await tx.creatorEarning.create({
          data: {
            creatorId: submission.creatorId,
            submissionId,
            festivalId: submission.festivalId,
            projectTitle: submission.project.title,
            festivalName: submission.festival.name,
            grossAmount: amount,
            platformFee,
            netAmount,
            currency,
            netAmountUsd,
            paidVia,
            organizerWalletAmount: walletAmount,
            organizerGatewayAmount: gatewayAmount,
          },
        });
        await tx.user.update({
          where: { id: submission.creatorId },
          data: { creatorWalletDebt: { decrement: netAmountUsd } },
        });
        return created;
      });
      return {
        entityType: "CreatorEarning",
        entityId: earning.id,
        summary: { submissionId, amount, currency, selectionStatus },
      };
    }

    case "marketing": {
      const userId = intent.userId!;
      const role = p.role as "creator" | "organizer";
      const serviceId = String(p.serviceId);
      const tierKey = String(p.tierKey);
      const unit = String(p.unit) as "day" | "week" | "month";
      const start = new Date(String(p.date));
      const end = computeEndDate(start, unit);
      const checkout = await computeMarketingTotal(userId, role, { serviceId, tierKey, unit }, intent.currency);
      const fullService = await prisma.marketingService.findUniqueOrThrow({ where: { id: serviceId } });
      const field = role === "creator" ? "creatorWalletDebt" : "organizerWalletDebt";

      const booking = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`;
        const overlapping = await tx.marketingBooking.count({
          where: { serviceId, status: { in: ["pending", "approved"] }, startDate: { lt: end }, endDate: { gt: start } },
        });
        if (overlapping >= fullService.slotsPerUnit) return null;
        const credit = intent.currency === "USD" ? await getWalletCredit(userId, role) : 0;
        const walletAmount = Math.round(Math.min(credit, checkout.total) * 100) / 100;
        if (walletAmount > 0) {
          await tx.user.update({ where: { id: userId }, data: { [field]: { increment: walletAmount } } });
        }
        return tx.marketingBooking.create({
          data: {
            serviceId,
            userId,
            role,
            festivalId: (p.festivalId as string | null) ?? null,
            projectId: (p.projectId as string | null) ?? null,
            tierKey: checkout.tier.key,
            tierLabel: checkout.tier.label,
            unit,
            startDate: start,
            endDate: end,
            price: checkout.basePrice,
            currency: checkout.currency,
            requiresUpgrade: checkout.upgrade.requiresUpgrade,
            upgradeFromTier: checkout.upgrade.requiresUpgrade ? checkout.upgrade.fromTier : null,
            upgradeToTier: checkout.upgrade.requiresUpgrade ? checkout.upgrade.toTier : null,
            upgradeAddOn: checkout.upgrade.requiresUpgrade ? checkout.upgrade.addOn : null,
            paidVia,
            walletAmount,
            gatewayAmount: Math.round((checkout.total - walletAmount) * 100) / 100,
            status: "pending",
          },
        });
      });

      if (!booking) {
        await autoRefund(intent.processor, paymentId, intent.orderId, intent.amount, intent.currency, `auto_mkt_${intent.id}`);
        throw new Error("The selected marketing slot was just filled. An automatic refund has been initiated.");
      }
      return {
        entityType: "MarketingBooking",
        entityId: booking.id,
        summary: { bookingId: booking.id, serviceTitle: checkout.service.title, status: "pending" },
      };
    }

    case "ticket": {
      const cart = p as {
        festivalId: string;
        buyerName: string;
        buyerEmail: string;
        buyerPhone?: string;
        customAnswers?: Record<string, unknown> | null;
        discountCode?: string;
        ticketProtection?: boolean;
        holdId?: string;
        tickets: Array<{ ticketTypeId: string; quantity: number; venueId?: string | null; date?: string | null; time?: string | null }>;
        exchangeRate?: number;
      };
      const checkoutRate = Number(cart.exchangeRate ?? 1);
      const usdRate = intent.currency === "USD" ? 1 : (await getExchangeRate(intent.currency, "USD")) ?? 1;
      const bookingRef = randomRef("BZ");

      const { firstOrderId, festivalName } = await prisma.$transaction(async (tx) => {
        const ids = cart.tickets.map((t) => t.ticketTypeId);
        await tx.$queryRaw`SELECT id FROM ticket_type WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
        await verifyAvailability(cart, tx);
        if (cart.holdId) {
          await tx.ticketHold.deleteMany({ where: { holdId: cart.holdId, expiresAt: { gt: new Date() } } });
        }
        const totals = convertGrandTotal(await computeTicketGrandTotal(tx, cart), checkoutRate);
        const festival = await tx.festival.findUniqueOrThrow({ where: { id: cart.festivalId } });
        let discountCodeApplied: string | null = null;
        if (cart.discountCode) {
          const dc = await tx.discountCode.findUnique({
            where: { festivalId_code: { festivalId: cart.festivalId, code: cart.discountCode.toUpperCase() } },
          });
          if (dc && isDiscountCodeUsable(dc, "tickets")) {
            discountCodeApplied = dc.code;
            await tx.discountCode.update({ where: { id: dc.id }, data: { currentUses: { increment: 1 } } });
          }
        }
        const feeByType = new Map(totals.feeLines.map((l) => [l.ticketTypeId, l]));
        let firstId = "";
        let totalOrgNet = 0;
        for (const t of cart.tickets) {
          const tt = await tx.ticketType.findFirstOrThrow({ where: { id: t.ticketTypeId, festivalId: cart.festivalId }, include: { venueDates: true } });
          const unitPrice = Math.round(Number(tt.price) * checkoutRate * 100) / 100;
          const fl = feeByType.get(t.ticketTypeId);
          const total = fl?.face ?? Math.round(unitPrice * t.quantity * 100) / 100;
          const orgNet = fl?.organizerNet ?? total;
          totalOrgNet += orgNet;
          const slot = tt.venueDates.length > 0
            ? tt.venueDates.find((vd) => vd.venueId === t.venueId && vd.date === t.date && vd.time === (t.time || null))
            : null;
          const order = await tx.ticketOrder.create({
            data: {
              festivalId: cart.festivalId,
              ticketTypeId: t.ticketTypeId,
              buyerName: cart.buyerName,
              buyerEmail: cart.buyerEmail,
              buyerPhone: cart.buyerPhone ?? null,
              customAnswers: (cart.customAnswers ?? undefined) as Prisma.InputJsonValue | undefined,
              quantity: t.quantity,
              unitPrice,
              total,
              currency: intent.currency,
              paidVia,
              bookingRef,
              discountCode: discountCodeApplied,
              discountAmount: 0,
              ticketProtection: Boolean(cart.ticketProtection),
              platformFeePct: fl?.feePct ?? 0,
              platformFeeAmount: fl?.fee ?? 0,
              organizerNet: orgNet,
              feePassedToBuyer: fl?.passedToBuyer ?? false,
              venueId: slot?.venueId ?? null,
              title: slot?.title ?? null,
              eventDate: slot?.date ?? tt.date,
              eventTime: slot?.time ?? tt.time,
              eventTimeTo: slot?.timeTo ?? null,
              status: "Confirmed",
            },
          });
          if (!firstId) firstId = order.id;
        }
        await settleOrganizerDebtFromRevenue(tx, festival.organizerId, Math.round(totalOrgNet * usdRate * 100) / 100);
        await tx.ticketCheckout.updateMany({
          where: { gateway: paidVia, orderId: intent.orderId },
          data: { bookingRef },
        });
        return { firstOrderId: firstId, festivalName: festival.name };
      });

      await sendBookingConfirmationEmail(bookingRef, cart.festivalId).catch(() => {});
      return {
        entityType: "TicketOrder",
        entityId: firstOrderId,
        summary: { bookingRef, festivalName, amount: intent.amount, currency: intent.currency },
      };
    }

    case "submission": {
      const creatorId = intent.userId!;
      const items = (p.items as Array<{
        projectId: string;
        festivalId: string;
        categoryId: string;
        tier: string;
        expectedFee?: number;
        protection?: boolean;
      }>) ?? [];
      const upgradeTier = p.upgradeTier as "Pro" | "Premium" | null;
      const createdIds: string[] = [];

      await prisma.$transaction(async (tx) => {
        if (upgradeTier) {
          const planId = upgradeTier.toLowerCase() as "pro" | "premium";
          await tx.user.update({ where: { id: creatorId }, data: { creatorMembership: planId } });
        }
        for (const item of items) {
          const festival = await tx.festival.findUnique({ where: { id: item.festivalId }, select: { organizerId: true, name: true } });
          if (!festival) continue;
          const project = await tx.project.findUnique({ where: { id: item.projectId }, select: { id: true } });
          if (!project) continue;
          const existing = await tx.submission.findFirst({
            where: { projectId: item.projectId, festivalId: item.festivalId, categoryId: item.categoryId },
          });
          if (existing) {
            createdIds.push(existing.id);
            continue;
          }
          const created = await tx.submission.create({
            data: {
              projectId: item.projectId,
              festivalId: item.festivalId,
              categoryId: item.categoryId,
              creatorId,
              organizerId: festival.organizerId,
              totalPaid: item.expectedFee ?? 0,
              organizerNet: item.expectedFee ?? 0,
              currency: intent.currency,
              paidVia,
              submissionStatus: "In Consideration",
              selectionStatus: "Under Review",
              submissionProtection: Boolean(item.protection),
            },
          });
          createdIds.push(created.id);
        }
        await logActivity(tx, {
          action: "submission.create",
          actor: { id: creatorId, role: "creator" },
          entityType: "Submission",
          entityId: createdIds[0] ?? intent.id,
          summary: `Completed ${createdIds.length} submission(s) via ${paidVia} (${formatMoney(intent.amount, intent.currency)}).`,
          metadata: { paidVia, processor: intent.processor, orderId: intent.orderId, paymentId, count: createdIds.length },
        });
      });

      return {
        entityType: "Submission",
        entityId: createdIds[0] ?? intent.id,
        summary: { count: createdIds.length, submissionIds: createdIds, amount: intent.amount, currency: intent.currency },
      };
    }
  }
}
