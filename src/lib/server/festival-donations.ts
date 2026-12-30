import { prisma } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { capturePayPalOrder, assertPayPalAmountMatches, PayPalError } from "@/lib/paypal";
import { assertRazorpayPayment, confirmRazorpayCapture, RazorpayError } from "@/lib/razorpay";
import { settleOrganizerDebtFromRevenue } from "@/lib/server/organizer-wallet";
import { sendEmail } from "@/lib/email";
import { newDonationReceivedEmail, donationThankYouEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { createRefundRequestLink } from "@/lib/server/refund-link";
import { parseCurrencyCode, formatMoney, isSupportedCurrency } from "@/lib/currency";
import { getExchangeRate } from "@/lib/server/geo-currency";
import { logActivity, type RequestMeta } from "@/lib/activity-log";

const GATEWAY_LABEL: Record<string, string> = { wallet: "Wallet Balance", razorpay: "Razorpay", paypal: "PayPal" };

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export class DonationActionError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function generateBookingRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let ref = "DN";
  for (let i = 0; i < 6; i++) ref += chars[Math.floor(Math.random() * chars.length)];
  return ref;
}

// Shared by the direct-purchase route and the PayPal create-order route so
// both agree on whether this festival/amount is even donatable before
// either creates a real PayPal order or writes a Donation row.
export async function assertDonatable(festivalId: string, amount: number) {
  if (!(amount > 0)) throw new DonationActionError(400, "INVALID_AMOUNT", "Enter a donation amount greater than zero.");
  const festival = await prisma.festival.findUnique({ where: { id: festivalId } });
  if (!festival || festival.approvalStatus !== "approved" || festival.suspended) {
    throw new DonationActionError(404, "NOT_FOUND", "Festival not found.");
  }
  if (!festival.acceptDonation) {
    throw new DonationActionError(400, "NOT_ACCEPTING", "This festival is not accepting donations.");
  }
  return festival;
}

// Razorpay can settle a donation in whatever currency the visitor is
// checking out in (matching ticket/submission checkout), not just the
// festival's own native currency. Shared by the create-order route (which
// opens the real Razorpay order) and purchaseDonation (which independently
// re-derives the same figure server-side to record/verify against — never
// trusting a client-supplied charged amount) so the two can't drift apart.
// Fails closed if live FX conversion is unavailable so a payment or ledger
// credit is never silently charged or recorded at a 1:1 rate.
export async function convertDonationAmount(amount: number, from: string, to: string): Promise<number> {
  if (from === to) return amount;
  const rate = await getExchangeRate(from, to);
  if (!rate || !Number.isFinite(rate) || rate <= 0) {
    throw new DonationActionError(503, "RATE_UNAVAILABLE", "Could not confirm the exchange rate. Please retry.");
  }
  return Math.round(amount * rate * 100) / 100;
}

export async function resolveDonationRazorpayCharge(
  nativeCurrency: string,
  amount: number,
  checkoutCurrency?: string,
): Promise<{ currency: string; amount: number }> {
  const requested = checkoutCurrency?.toUpperCase();
  if (!requested || !isSupportedCurrency(requested) || requested === nativeCurrency) {
    return { currency: nativeCurrency, amount };
  }
  return { currency: requested, amount: await convertDonationAmount(amount, nativeCurrency, requested) };
}

export async function purchaseDonation(input: {
  festivalId: string;
  amount: number;
  donorName?: string;
  donorEmail?: string;
  message?: string;
  paidVia: "wallet" | "razorpay" | "paypal";
  paypalOrderId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  // Only meaningful for paidVia "razorpay" — the currency the visitor was
  // shown/checked out in (see resolveDonationRazorpayCharge above). Omitted
  // (or unsupported/same as native), Razorpay settles in the festival's own
  // currency, same as before checkout-currency support existed.
  checkoutCurrency?: string;
  // The signed-in donor, if any — a guest checkout simply omits this.
  session?: { id: string; name: string; email: string } | null;
  request?: RequestMeta;
}) {
  const festival = await assertDonatable(input.festivalId, input.amount);

  // The donation amount is always entered in the festival's own currency
  // (matching tickets/submissions) — Razorpay can settle in that currency,
  // or convert to the visitor's checkout currency (see above); PayPal
  // (USD-only, see donate/paypal/create-order) and the donor's wallet
  // credit (always a USD balance) need the USD-equivalent instead.
  const currencyCode = parseCurrencyCode(festival.currency);
  const usdAmount = await convertDonationAmount(input.amount, currencyCode, "USD");
  const razorpayCharge =
    input.paidVia === "razorpay"
      ? await resolveDonationRazorpayCharge(currencyCode, input.amount, input.checkoutCurrency)
      : null;

  if (input.paidVia === "wallet" && !input.session) {
    throw new DonationActionError(401, "UNAUTHENTICATED", "Sign in to pay with your wallet balance.");
  }

  let paypalCaptureId: string | null = null;
  let razorpayPaymentId: string | null = null;
  if (input.paidVia === "paypal") {
    if (!input.paypalOrderId) {
      throw new DonationActionError(400, "MISSING_PAYPAL_ORDER", "Missing PayPal order reference.");
    }
    try {
      const captured = await capturePayPalOrder(input.paypalOrderId);
      assertPayPalAmountMatches(captured, usdAmount);
      paypalCaptureId = captured.captureId;
    } catch (err) {
      if (err instanceof PayPalError) throw new DonationActionError(err.status, "PAYPAL_ERROR", err.message);
      throw err;
    }
  } else if (input.paidVia === "razorpay") {
    try {
      const { orderId, paymentId } = assertRazorpayPayment({
        orderId: input.razorpayOrderId,
        paymentId: input.razorpayPaymentId,
        signature: input.razorpaySignature,
      });
      await confirmRazorpayCapture(orderId, paymentId, razorpayCharge!.amount, razorpayCharge!.currency);
      razorpayPaymentId = paymentId;
    } catch (err) {
      if (err instanceof RazorpayError) throw new DonationActionError(err.status, "RAZORPAY_ERROR", err.message);
      throw err;
    }
  }

  const donorName = input.donorName?.trim() || input.session?.name || null;
  const donorEmail = input.donorEmail?.trim() || input.session?.email || null;

  // Idempotency: a double-click, or a client retry after a lost response,
  // would otherwise re-verify (harmlessly) and double-record one real
  // charge as two donations. If this exact payment already backs a
  // donation, return its existing reference instead of donating again.
  if (paypalCaptureId || razorpayPaymentId) {
    const already = await prisma.donation.findFirst({
      where: paypalCaptureId ? { paypalCaptureId } : { razorpayPaymentId },
    });
    if (already) return { bookingRef: already.bookingRef };
  }

  let txOut;
  try {
    txOut = await prisma.$transaction(async (tx) => {
    // A wallet donation spends an existing credit only — it must never open
    // up new debt the way a "Pay Later" membership purchase would. Checked
    // inside the transaction (not just up front) so a concurrent spend of
    // the same credit can't double-book it.
    if (input.paidVia === "wallet") {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${input.session!.id} FOR UPDATE`;
      const user = await tx.user.findUniqueOrThrow({ where: { id: input.session!.id }, select: { creatorWalletDebt: true } });
      const credit = -Number(user.creatorWalletDebt); // creatorWalletDebt is negative when there's a credit
      if (credit <= 0) {
        throw new DonationActionError(409, "NO_WALLET_BALANCE", "You don't have a wallet balance available to donate with.");
      }
      if (usdAmount > credit) {
        throw new DonationActionError(409, "INSUFFICIENT_WALLET_BALANCE", `Your wallet balance (${formatMoney(credit, "USD")}) is less than this donation amount.`);
      }
      await tx.user.update({
        where: { id: input.session!.id },
        data: { creatorWalletDebt: { increment: usdAmount } },
      });
    }

    let ref = "";
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateBookingRef();
      const existing = await tx.donation.findUnique({ where: { bookingRef: candidate } });
      if (!existing) {
        ref = candidate;
        break;
      }
    }
    if (!ref) throw new DonationActionError(500, "INTERNAL_ERROR", "Failed to generate a donation reference.");

    // What actually got charged, not what was shown while picking an
    // amount: Razorpay settles in the festival's own currency or the
    // visitor's checkout currency (see resolveDonationRazorpayCharge), but
    // PayPal and the wallet credit are always USD (see the conversion
    // above) — the row has to carry whichever one really moved money, since
    // refunds (decideDonation) replay this exact amount/currency straight
    // back to the gateway.
    const chargedAmount = razorpayCharge ? razorpayCharge.amount : usdAmount;
    const chargedCurrency = razorpayCharge ? razorpayCharge.currency : "USD";

    const created = await tx.donation.create({
      data: {
        festivalId: input.festivalId,
        donorId: input.session?.id ?? null,
        donorName,
        donorEmail,
        amount: chargedAmount,
        currency: chargedCurrency,
        message: input.message?.trim() || null,
        paidVia: input.paidVia,
        paypalOrderId: input.paidVia === "paypal" ? input.paypalOrderId : null,
        paypalCaptureId,
        razorpayOrderId: input.paidVia === "razorpay" ? input.razorpayOrderId : null,
        razorpayPaymentId,
        bookingRef: ref,
      },
    });

    // Real revenue for the organizer — pay down any outstanding "Pay Later"
    // wallet debt from it first, before anything else. That debt is tracked
    // in USD, so the converted amount is used here, not the festival-currency one.
    await settleOrganizerDebtFromRevenue(tx, festival.organizerId, usdAmount);

    await createNotification(tx, {
      userId: festival.organizerId,
      source: "System",
      title: "New Donation Received",
      body: `${donorName || "An anonymous donor"} donated ${formatMoney(input.amount, currencyCode)} to ${festival.name} — ref ${ref}.`,
      audience: "organizer",
    });

    await logActivity(tx, {
      action: "donation.purchase",
      actor: {
        id: input.session?.id ?? null,
        role: "user",
        name: donorName || input.session?.name,
        email: donorEmail || input.session?.email,
      },
      entityType: "Donation",
      entityId: created.id,
      summary: `${donorName || "An anonymous donor"} donated ${formatMoney(input.amount, currencyCode)} to ${festival.name} (${ref}).`,
      metadata: { bookingRef: ref, festivalId: input.festivalId, paidVia: input.paidVia, charged: chargedAmount, chargedCurrency },
      request: input.request,
    });

    return { ref, donationId: created.id };
    });
  } catch (err) {
    // Backstop for the narrow race the pre-check above can't catch — the
    // unique constraint is what actually settles it; the loser lands here
    // and gets the winner's row instead of erroring.
    if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002" && (paypalCaptureId || razorpayPaymentId)) {
      const already = await prisma.donation.findFirst({
        where: paypalCaptureId ? { paypalCaptureId } : { razorpayPaymentId },
      });
      if (already) return { bookingRef: already.bookingRef };
    }
    throw err;
  }
  const { ref: bookingRef, donationId } = txOut;

  // Sent after the transaction commits — a failed email must never roll
  // back a real donation that's already been captured/charged.
  try {
    const organizer = await prisma.user.findUnique({ where: { id: festival.organizerId }, select: { name: true, email: true } });
    if (organizer) {
      await sendEmail({
        to: organizer.email,
        subject: `New Donation — ${formatMoney(input.amount, currencyCode)} for ${festival.name}`,
        html: newDonationReceivedEmail({
          name: organizer.name,
          festivalName: festival.name,
          donorName: donorName || "Anonymous donor",
          donorEmail,
          amount: input.amount,
          currency: currencyCode,
          gatewayLabel: GATEWAY_LABEL[input.paidVia] ?? input.paidVia,
          bookingRef,
          message: input.message?.trim() || null,
          receivedDateLabel: fmtDate(new Date()),
          manageUrl: `${getSiteUrl()}/organizer-dashboard?section=transactions`,
        }),
      });
    }
  } catch (emailErr) {
    console.error("Failed to send donation notification email:", emailErr);
  }

  // The donor's own confirmation, carrying the refund-request link — donors
  // are frequently guests with no dashboard, so this email is their only
  // way to request one (see docs/refund-system-plan.md and the 24-hour
  // window enforced in public/refund-request/route.ts).
  if (donorEmail) {
    try {
      const refundUrl = await createRefundRequestLink("Donation", donationId);
      await sendEmail({
        to: donorEmail,
        subject: `Thank You for Your Donation — ${festival.name}`,
        html: donationThankYouEmail({
          donorName: donorName || "there",
          festivalName: festival.name,
          amount: input.amount,
          currency: currencyCode,
          bookingRef,
          refundUrl,
        }),
      });
    } catch (emailErr) {
      console.error("Failed to send donor thank-you email:", emailErr);
    }
  }

  return { bookingRef };
}
