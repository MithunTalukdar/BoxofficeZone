import { prisma } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { logActivity } from "@/lib/activity-log";
import { parseCurrencyCode } from "@/lib/currency";
import { getExchangeRate } from "@/lib/server/geo-currency";
import { getWalletCredit } from "@/lib/server/marketing-checkout";
import { capturePayPalOrder, assertPayPalAmountMatches, createPayPalOrder, PayPalError } from "@/lib/paypal";
import { createRazorpayOrder, assertRazorpayPayment, confirmRazorpayCapture, RazorpayError } from "@/lib/razorpay";
import { checkCertificateAutoIssuance } from "@/lib/server/certificate-issuance";

// Same platform cut applied to a submission's paid entry fee elsewhere in
// the app (src/app/creator-dashboard/components/transactionsShared.tsx) —
// kept as its own constant here since that file is client-only.
export const PLATFORM_FEE_RATE = 0.1;

export class PrizeAwardError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const WINNER_SELECTION_STATUSES = new Set(["Award/Prize Winner", "Winner"]);

async function loadAwardableSubmission(organizerId: string, submissionId: string) {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: { festival: true, project: true },
  });
  if (!submission || submission.organizerId !== organizerId) {
    throw new PrizeAwardError(404, "NOT_FOUND", "Submission not found.");
  }
  if (submission.submissionStatus === "Withdrawn") {
    throw new PrizeAwardError(409, "WITHDRAWN", "This submission was withdrawn and can no longer be acted on.");
  }
  if (submission.prizeCreditedAt) {
    throw new PrizeAwardError(409, "ALREADY_AWARDED", "A prize has already been credited for this submission.");
  }
  return submission;
}

// A prize is real money the ORGANIZER pays out of pocket — an existing
// wallet credit covers as much of it as possible, and whatever's left needs
// a gateway payment. This prices that remainder so a Razorpay/PayPal order
// can be opened for exactly it.
//
// The organizer's wallet credit is a USD balance (organizerWalletDebt —
// same ledger as marketing-services checkout and on-demand payouts), while
// `amount` is priced in the festival's own currency. Subtracting one from
// the other would silently treat, say, 500 USD of credit as 500 INR — so
// the credit is only ever applied when the prize itself is USD-denominated
// too, matching how DonationModal.tsx gates its own wallet-credit option
// (isUsdFestival) for the exact same reason.
export async function previewPrizePayment(organizerId: string, submissionId: string, amount: number) {
  if (!(amount > 0)) throw new PrizeAwardError(400, "INVALID_AMOUNT", "Enter a prize amount greater than zero.");
  const submission = await loadAwardableSubmission(organizerId, submissionId);
  const currency = parseCurrencyCode(submission.festival.currency);
  // Confirm FX conversion before capturing any payment or debiting wallet credit.
  const rate = currency === "USD" ? 1 : await getExchangeRate(currency, "USD");
  if (!rate || !Number.isFinite(rate) || rate <= 0) {
    throw new PrizeAwardError(503, "RATE_UNAVAILABLE", "Could not confirm the exchange rate. Please retry.");
  }
  const credit = currency === "USD" ? await getWalletCredit(organizerId, "organizer") : 0;
  const remaining = Math.round(Math.max(0, amount - credit) * 100) / 100;
  return { currency, credit, remaining };
}

export async function createPrizeRazorpayOrder(organizerId: string, submissionId: string, amount: number) {
  const { currency, remaining } = await previewPrizePayment(organizerId, submissionId, amount);
  if (!(remaining > 0)) {
    throw new PrizeAwardError(400, "NO_PAYMENT_NEEDED", "Your wallet balance already covers this prize in full.");
  }
  return createRazorpayOrder(remaining, currency, { receipt: `prize_${Date.now()}` });
}

export async function createPrizePayPalOrder(organizerId: string, submissionId: string, amount: number) {
  const { currency, remaining } = await previewPrizePayment(organizerId, submissionId, amount);
  if (!(remaining > 0)) {
    throw new PrizeAwardError(400, "NO_PAYMENT_NEEDED", "Your wallet balance already covers this prize in full.");
  }
  const { orderId } = await createPayPalOrder(remaining, currency, { description: "BoxOfficeZone festival prize award" });
  return { orderId, amount: remaining, currency };
}

// Awards real prize money: the organizer pays for it (wallet credit applied
// first, up to whatever's available and never creating debt, with any
// remainder verified via Razorpay/PayPal), then the creator's wallet is
// credited (minus the platform fee, converted to USD) — all inside one
// transaction alongside the CreatorEarning audit row. One-time: a submission
// that already has prizeCreditedAt set can't be awarded again.
export async function awardSubmissionPrize(
  organizerId: string,
  submissionId: string,
  input: {
    amount: number;
    selectionStatus: string;
    paidVia: "wallet" | "razorpay" | "paypal";
    paypalOrderId?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
  },
) {
  if (!(input.amount > 0)) {
    throw new PrizeAwardError(400, "INVALID_AMOUNT", "Enter a prize amount greater than zero.");
  }
  if (!WINNER_SELECTION_STATUSES.has(input.selectionStatus)) {
    throw new PrizeAwardError(400, "INVALID_STATUS", "Prize money can only be awarded alongside a winning selection status.");
  }

  const submission = await loadAwardableSubmission(organizerId, submissionId);
  const currency = parseCurrencyCode(submission.festival.currency);
  // Confirm FX conversion before capturing any payment or debiting wallet credit.
  const rate = currency === "USD" ? 1 : await getExchangeRate(currency, "USD");
  if (!rate || !Number.isFinite(rate) || rate <= 0) {
    throw new PrizeAwardError(503, "RATE_UNAVAILABLE", "Could not confirm the exchange rate. Please retry.");
  }

  let paypalCaptureId: string | null = null;
  let razorpayVerifiedPaymentId: string | null = null;
  try {
    if (input.paidVia === "paypal") {
      if (!input.paypalOrderId) {
        throw new PrizeAwardError(400, "MISSING_PAYPAL_ORDER", "Missing PayPal order reference.");
      }
      const captured = await capturePayPalOrder(input.paypalOrderId);
      const credit = currency === "USD" ? await getWalletCredit(organizerId, "organizer") : 0;
      const expectedRemaining = Math.round(Math.max(0, input.amount - credit) * 100) / 100;
      assertPayPalAmountMatches(captured, expectedRemaining, currency);
      paypalCaptureId = captured.captureId;
    } else if (input.paidVia === "razorpay") {
      const { orderId, paymentId } = assertRazorpayPayment({
        orderId: input.razorpayOrderId,
        paymentId: input.razorpayPaymentId,
        signature: input.razorpaySignature,
      });
      const credit = currency === "USD" ? await getWalletCredit(organizerId, "organizer") : 0;
      const expectedRemaining = Math.round(Math.max(0, input.amount - credit) * 100) / 100;
      if (expectedRemaining > 0) {
        await confirmRazorpayCapture(orderId, paymentId, expectedRemaining, currency);
      }
      razorpayVerifiedPaymentId = paymentId;
    }
  } catch (err) {
    if (err instanceof PayPalError) throw new PrizeAwardError(err.status, "PAYPAL_ERROR", err.message);
    if (err instanceof RazorpayError) throw new PrizeAwardError(err.status, "RAZORPAY_ERROR", err.message);
    throw err;
  }

  const platformFee = Math.round(input.amount * PLATFORM_FEE_RATE * 100) / 100;
  const netAmount = Math.round((input.amount - platformFee) * 100) / 100;
  const netAmountUsd = Math.round(netAmount * rate * 100) / 100;
  const now = new Date();

  const { updated, earning } = await prisma.$transaction(async (tx) => {
    // Lock the organizer's user row so concurrent prize awards cannot
    // double-spend the same wallet credit or race the same payment reference.
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${organizerId} FOR UPDATE`;

    if (input.paidVia === "paypal" && (paypalCaptureId || input.paypalOrderId)) {
      const reused = await tx.creatorEarning.findFirst({
        where: {
          OR: [
            ...(paypalCaptureId ? [{ paypalCaptureId }] : []),
            ...(input.paypalOrderId ? [{ paypalOrderId: input.paypalOrderId }] : []),
          ],
        },
        select: { id: true },
      });
      if (reused) {
        throw new PrizeAwardError(409, "PAYMENT_ALREADY_USED", "This payment reference has already been used for another prize award.");
      }
    } else if (input.paidVia === "razorpay" && (razorpayVerifiedPaymentId || input.razorpayOrderId)) {
      const reused = await tx.creatorEarning.findFirst({
        where: {
          OR: [
            ...(razorpayVerifiedPaymentId ? [{ razorpayPaymentId: razorpayVerifiedPaymentId }] : []),
            ...(input.razorpayOrderId ? [{ razorpayOrderId: input.razorpayOrderId }] : []),
          ],
        },
        select: { id: true },
      });
      if (reused) {
        throw new PrizeAwardError(409, "PAYMENT_ALREADY_USED", "This payment reference has already been used for another prize award.");
      }
    }

    // Re-read the organizer's credit inside the transaction so a concurrent
    // spend of the same credit can't double-book it. Only ever applied for a
    // USD-priced prize — see the currency note on previewPrizePayment above.
    const orgUser = await tx.user.findUniqueOrThrow({ where: { id: organizerId }, select: { organizerWalletDebt: true } });
    const orgCredit = currency === "USD" ? Math.max(0, -Number(orgUser.organizerWalletDebt)) : 0;
    const walletAmount = Math.round(Math.min(orgCredit, input.amount) * 100) / 100;
    const gatewayAmount = Math.round((input.amount - walletAmount) * 100) / 100;

    if (gatewayAmount > 0.01 && input.paidVia === "wallet") {
      throw new PrizeAwardError(409, "INSUFFICIENT_WALLET_BALANCE", "Your wallet balance doesn't fully cover this prize — choose a payment method to pay the remaining amount.");
    }

    // Atomically claim the submission inside the transaction so two concurrent
    // award requests for the same submission cannot double-credit the creator.
    const claim = await tx.submission.updateMany({
      where: {
        id: submissionId,
        organizerId,
        prizeCreditedAt: null,
        submissionStatus: { not: "Withdrawn" },
      },
      data: {
        prizeAmount: input.amount,
        prizeCurrency: currency,
        prizeAwardedAt: now,
        prizeCreditedAt: now,
        selectionStatus: input.selectionStatus,
      },
    });
    if (claim.count === 0) {
      throw new PrizeAwardError(409, "ALREADY_AWARDED", "A prize has already been credited for this submission, or it was withdrawn.");
    }

    if (walletAmount > 0) {
      await tx.user.update({ where: { id: organizerId }, data: { organizerWalletDebt: { increment: walletAmount } } });
    }

    const updated = await tx.submission.findUniqueOrThrow({ where: { id: submissionId } });

    const earning = await tx.creatorEarning.create({
      data: {
        creatorId: submission.creatorId,
        submissionId: submission.id,
        festivalId: submission.festivalId,
        projectTitle: submission.project.title,
        festivalName: submission.festival.name,
        grossAmount: input.amount,
        platformFee,
        netAmount,
        currency,
        netAmountUsd,
        // Keeps the gateway's name even if the organizer's wallet credit
        // happened to grow enough (a rare race) to cover the whole amount by
        // the time this transaction runs — a verified gateway payment was
        // already captured/confirmed above and must stay on the record.
        paidVia: paypalCaptureId || razorpayVerifiedPaymentId ? input.paidVia : "wallet",
        organizerWalletAmount: walletAmount,
        organizerGatewayAmount: gatewayAmount,
        paypalOrderId: input.paidVia === "paypal" ? input.paypalOrderId : null,
        paypalCaptureId,
        razorpayOrderId: input.paidVia === "razorpay" ? input.razorpayOrderId : null,
        razorpayPaymentId: razorpayVerifiedPaymentId,
      },
    });

    await tx.user.update({
      where: { id: submission.creatorId },
      data: { creatorWalletDebt: { decrement: netAmountUsd } },
    });

    const organizer = await tx.user.findUnique({ where: { id: organizerId }, select: { name: true, email: true } });
    await logActivity(tx, {
      action: "prize.award",
      actor: { id: organizerId, role: "organizer", name: organizer?.name, email: organizer?.email },
      entityType: "CreatorEarning",
      entityId: earning.id,
      summary: `${organizer?.name || "An organizer"} awarded ${currency} ${input.amount.toFixed(2)} for "${submission.project.title}" at ${submission.festival.name}.`,
      metadata: { submissionId: submission.id, festivalId: submission.festivalId, creatorId: submission.creatorId, gross: input.amount, platformFee, netAmountUsd, paidVia: earning.paidVia },
    });

    return { updated, earning };
  });

  await createNotification(prisma, {
    userId: submission.creatorId,
    source: "Festival",
    title: "Prize Money Credited",
    body: `You were awarded ${currency} ${input.amount.toFixed(2)} for "${submission.project.title}" at ${submission.festival.name} — $${netAmountUsd.toFixed(2)} has been credited to your wallet.`,
    audience: "creator",
  });

  checkCertificateAutoIssuance({
    submissionId: updated.id,
    festivalId: submission.festivalId,
    selectionStatus: updated.selectionStatus,
  }).catch((err) => console.error("Failed to auto-issue certificate", err));

  return { submission: updated, earning };
}

export async function getCreatorWalletSummary(creatorId: string) {
  const [user, earnings] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: creatorId }, select: { creatorWalletDebt: true } }),
    prisma.creatorEarning.findMany({ where: { creatorId }, orderBy: { createdAt: "desc" } }),
  ]);
  const debt = Number(user.creatorWalletDebt);
  return {
    balance: debt < 0 ? Math.round(Math.abs(debt) * 100) / 100 : 0,
    owed: debt > 0 ? debt : 0,
    earnings,
  };
}
