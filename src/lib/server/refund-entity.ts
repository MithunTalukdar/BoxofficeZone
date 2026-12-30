import { prisma } from "@/lib/auth";

// Denormalizes just enough of the source entity for admin refund lists and
// analytics to render without a separate lookup per row.
export async function describeEntity(entityType: string, entityId: string) {
  if (entityType === "TicketOrder") {
    const order = await prisma.ticketOrder.findUnique({
      where: { id: entityId },
      include: { ticketType: { select: { name: true } }, festival: { select: { id: true, name: true, slug: true } } },
    });
    if (!order) return null;
    const activeQuantity = order.quantity - order.refundedQuantity;
    return {
      festivalId: order.festival.id,
      festivalName: order.festival.name,
      festivalSlug: order.festival.slug,
      requesterName: order.buyerName,
      requesterEmail: order.buyerEmail,
      summary: `${order.cancellationRequestedQty ?? activeQuantity} × ${order.ticketType.name}`,
      protected: order.ticketProtection,
      purchasedAt: order.createdAt.toISOString(),
      fullAmount: (() => {
        const netUnitPrice = order.quantity > 0 ? (Number(order.total) - Number(order.discountAmount)) / order.quantity : 0;
        return Math.round(netUnitPrice * (order.cancellationRequestedQty ?? activeQuantity) * 100) / 100;
      })(),
    };
  }
  if (entityType === "Submission") {
    const submission = await prisma.submission.findUnique({
      where: { id: entityId },
      include: { creator: { select: { name: true, email: true } }, festival: { select: { id: true, name: true, slug: true } }, project: { select: { title: true } } },
    });
    if (!submission) return null;
    return {
      festivalId: submission.festival.id,
      festivalName: submission.festival.name,
      festivalSlug: submission.festival.slug,
      requesterName: submission.creator.name,
      requesterEmail: submission.creator.email,
      summary: submission.project.title,
      protected: submission.submissionProtection,
      purchasedAt: submission.submittedAt.toISOString(),
      fullAmount: Number(submission.totalPaid),
    };
  }
  if (entityType === "MarketingBooking") {
    const booking = await prisma.marketingBooking.findUnique({
      where: { id: entityId },
      include: { service: { select: { title: true } }, user: { select: { name: true, email: true } }, festival: { select: { id: true, name: true, slug: true } } },
    });
    if (!booking) return null;
    return {
      festivalId: booking.festival?.id ?? null,
      festivalName: booking.festival?.name ?? null,
      festivalSlug: booking.festival?.slug ?? null,
      requesterName: booking.user.name,
      requesterEmail: booking.user.email,
      summary: `${booking.service.title} (${booking.tierLabel})`,
      protected: null,
      purchasedAt: booking.createdAt.toISOString(),
      fullAmount: null,
    };
  }
  if (entityType === "Donation") {
    const donation = await prisma.donation.findUnique({
      where: { id: entityId },
      include: { festival: { select: { id: true, name: true, slug: true } } },
    });
    if (!donation) return null;
    return {
      festivalId: donation.festival.id,
      festivalName: donation.festival.name,
      festivalSlug: donation.festival.slug,
      requesterName: donation.donorName,
      requesterEmail: donation.donorEmail,
      summary: `Donation ${donation.bookingRef}`,
      protected: null,
      purchasedAt: donation.createdAt.toISOString(),
      fullAmount: Number(donation.amount),
    };
  }
  if (entityType === "MembershipSubscription") {
    const sub = await prisma.membershipSubscription.findUnique({
      where: { id: entityId },
      include: { user: { select: { name: true, email: true } } },
    });
    if (!sub) return null;
    return {
      festivalId: null,
      festivalName: null,
      festivalSlug: null,
      requesterName: sub.user.name,
      requesterEmail: sub.user.email,
      summary: `${sub.role === "creator" ? "Creator" : "Organizer"} ${sub.planId} (${sub.billing})`,
      protected: null,
      purchasedAt: sub.purchasedAt.toISOString(),
      fullAmount: null,
    };
  }
  return null;
}
