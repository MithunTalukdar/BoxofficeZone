import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { getCancellationEligibility } from "@/lib/ticket-cancellation";
import { getRefundCutoffConfig } from "@/lib/server/protection-fee";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;

  const festival = await prisma.festival.findFirst({
    where: { slug },
    select: { id: true, name: true, slug: true, eventStartDate: true },
  });
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
  }

  const order = await prisma.ticketOrder.findFirst({
    where: { id, festivalId: festival.id },
    include: { ticketType: { select: { name: true, date: true, time: true } } },
  });
  if (!order) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "We couldn't find that ticket." } }, { status: 404 });
  }

  const total = Number(order.total);
  const unitPrice = Number(order.unitPrice);
  const cutoffConfig = await getRefundCutoffConfig(prisma);
  const { eligible, deadline, refundRate } = getCancellationEligibility({
    ticketProtection: order.ticketProtection,
    createdAt: order.createdAt,
    eventStartDate: festival.eventStartDate,
    nonProtectedRate: cutoffConfig.ticketNonProtectedRefundPct / 100,
    nonProtectedWindowHours: cutoffConfig.ticketNonProtectedWindowHours,
    protectedWindowDaysBeforeEvent: cutoffConfig.ticketProtectedWindowDaysBeforeEvent,
  });

  const eligibleForCancellation =
    order.source !== "manual" &&
    order.status === "Confirmed" &&
    order.checkedInCount === 0 &&
    order.cancellationStatus !== "Pending" &&
    eligible;

  return NextResponse.json({
    data: {
      id: order.id,
      bookingRef: order.bookingRef,
      festivalName: festival.name,
      festivalSlug: festival.slug,
      ticketTypeName: order.ticketType.name,
      quantity: order.quantity,
      unitPrice,
      total,
      currency: order.currency,
      status: order.status,
      source: order.source,
      ticketProtection: order.ticketProtection,
      buyerName: order.buyerName,
      buyerEmail: order.buyerEmail,
      createdAt: order.createdAt.toISOString(),
      checkedInCount: order.checkedInCount,
      eligibleForCancellation,
      eligibilityDeadline: deadline ? deadline.toISOString() : null,
      refundRate,
      policy: {
        nonProtectedWindowHours: cutoffConfig.ticketNonProtectedWindowHours,
        protectedWindowDaysBeforeEvent: cutoffConfig.ticketProtectedWindowDaysBeforeEvent,
        nonProtectedProcessingFeePct: cutoffConfig.ticketNonProtectedProcessingFeePct,
      },
      cancellationRequest:
        order.cancellationStatus === "Pending" || order.cancellationStatus === "Rejected"
          ? {
              status: order.cancellationStatus,
              quantity: order.cancellationRequestedQty,
              requestedAt: order.cancellationRequestedAt?.toISOString() ?? null,
              refundMethod: order.cancellationRefundMethod,
              estimatedRefund: order.cancellationEstimatedRefund ? Number(order.cancellationEstimatedRefund) : null,
            }
          : null,
      cancellation: order.cancelledAt
        ? {
            cancelledAt: order.cancelledAt.toISOString(),
            refundMethod: order.refundMethod,
            refundAmount: order.refundAmount ? Number(order.refundAmount) : null,
          }
        : null,
    },
  });
}
