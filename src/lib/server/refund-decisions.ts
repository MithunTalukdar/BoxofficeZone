import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { issueGatewayRefund } from "@/lib/server/refund-gateway";
import { formatMoney } from "@/lib/currency";

// Donations have no self-service requester — admin both files and resolves
// the request in one action (see docs/refund-system-plan.md §5.2's donation
// row). Shared between admin/refund-requests/[id]/route.ts (the generic
// decide endpoint) and admin/donations/[id]/refund/route.ts (which creates
// the RefundRequest already at "pending_admin" and immediately calls this).
export async function decideDonation(
  refundRequest: { id: string; entityId: string; requestedAmount: unknown },
  decision: "approve" | "reject",
  approvedAmount: number | undefined,
  note: string | undefined,
  adminId: string,
) {
  const donation = await prisma.donation.findUnique({ where: { id: refundRequest.entityId } });
  if (!donation) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "The underlying donation no longer exists." } }, { status: 404 });
  }

  if (decision === "reject") {
    await prisma.refundRequest.update({
      where: { id: refundRequest.id },
      data: { status: "rejected_by_admin", adminDecisionAt: new Date(), adminDecisionById: adminId, adminNote: note ?? null },
    });
    return NextResponse.json({ data: { id: refundRequest.id, status: "rejected_by_admin" } });
  }

  const amount = approvedAmount ?? Number(refundRequest.requestedAmount);
  // Never let an admin-adjusted amount exceed what's actually left to refund
  // — cumulative across any earlier partial refund against this same
  // donation (see the equivalent guard in decideTicketOrder). Without
  // netting out alreadyRefunded here, a second refund request created after
  // a partial one would validate against the full original amount again.
  const alreadyRefunded = Number(donation.refundAmount ?? 0);
  const maxRefundable = Math.round((Number(donation.amount) - alreadyRefunded) * 100) / 100;
  if (amount > maxRefundable) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: `Approved amount can't exceed what's left to refund (${formatMoney(maxRefundable, donation.currency)}).`,
        },
      },
      { status: 400 },
    );
  }

  let gatewayRefundId: string | null = null;
  if (amount > 0 && (donation.paidVia === "razorpay" || donation.paidVia === "paypal" || donation.paidVia === "stripe" || donation.paidVia === "cashfree" || donation.paidVia === "card")) {
    try {
      const result = await issueGatewayRefund({
        gateway: donation.paidVia,
        razorpayPaymentId: donation.razorpayPaymentId,
        paypalCaptureId: donation.paypalCaptureId,
        entityType: "Donation",
        entityId: donation.id,
        amount,
        currency: donation.currency,
        idempotencyKey: refundRequest.id,
      });
      gatewayRefundId = result.gatewayRefundId;
    } catch (err) {
      const message = err instanceof Error ? err.message : "The refund could not be processed.";
      await prisma.refundRequest.update({
        where: { id: refundRequest.id },
        data: { status: "failed", failureReason: message, adminDecisionAt: new Date(), adminDecisionById: adminId, approvedAmount: amount },
      });
      // 500, not 502/504 — Cloudflare silently replaces those specific
      // status codes with its own generic error page (see PayPalError).
      return NextResponse.json({ error: { code: "GATEWAY_ERROR", message } }, { status: 500 });
    }
  } else if (amount > 0 && donation.paidVia === "wallet" && !donation.donorId) {
    // A wallet donation always came from a signed-in creator spending an
    // existing credit (never a guest) — if that link is somehow missing
    // there's no wallet to credit back.
    const message = "This wallet donation has no donor account to credit.";
    await prisma.refundRequest.update({
      where: { id: refundRequest.id },
      data: { status: "failed", failureReason: message, adminDecisionAt: new Date(), adminDecisionById: adminId, approvedAmount: amount },
    });
    return NextResponse.json({ error: { code: "MISSING_REQUESTER", message } }, { status: 409 });
  }

  await prisma.$transaction(async (tx) => {
    // A wallet-paid donation spent an existing credit rather than charging a
    // gateway — refunding it means crediting that same wallet back.
    if (amount > 0 && donation.paidVia === "wallet" && donation.donorId) {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${donation.donorId} FOR UPDATE`;
      await tx.user.update({
        where: { id: donation.donorId },
        data: { creatorWalletDebt: { decrement: Math.round(amount * 100) / 100 } },
      });
    }

    const totalRefunded = Math.round((alreadyRefunded + amount) * 100) / 100;
    // Only flips to "Refunded" once the full amount has been refunded
    // (cumulatively) — a partial refund leaves status "Received" so the
    // remaining balance stays refundable via a later request.
    const fullyRefunded = totalRefunded >= Number(donation.amount) - 0.005;
    await tx.donation.update({
      where: { id: donation.id },
      data: { status: fullyRefunded ? "Refunded" : "Received", refundedAt: new Date(), refundAmount: totalRefunded },
    });
    await tx.refundRequest.update({
      where: { id: refundRequest.id },
      data: {
        status: "refunded",
        adminDecisionAt: new Date(),
        adminDecisionById: adminId,
        adminNote: note ?? null,
        approvedAmount: amount,
        gatewayRefundId,
        gatewayRefundedAmount: amount,
        refundedAt: new Date(),
      },
    });
  });

  return NextResponse.json({ data: { id: refundRequest.id, status: "refunded", refundAmount: amount } });
}
