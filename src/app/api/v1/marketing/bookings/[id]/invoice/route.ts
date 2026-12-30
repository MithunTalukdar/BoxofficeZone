import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { buildMarketingBookingInvoicePdf } from "@/lib/server/marketing-invoice-pdf";

// Role-agnostic like GET /api/v1/marketing/bookings — a booking belongs to
// whichever user made it (creator or organizer), scoped by userId only.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, creatorId, creator, isTeamMember, error } = await requireCreatorAccess("marketing", "view");
  if (error) return error;
  const { id } = await params;

  const booking = await prisma.marketingBooking.findFirst({
    where: isTeamMember
      ? { id, userId: creatorId!, role: "creator" }
      : { id, userId: { in: [session!.user.id, creatorId!] } },
    include: { service: { select: { title: true, category: true } } },
  });
  if (!booking) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Invoice not found." } }, { status: 404 });
  }

  const pdf = buildMarketingBookingInvoicePdf({
    bookingId: booking.id.slice(-8).toUpperCase(),
    buyerName: booking.userId === creatorId ? creator!.name : session!.user.name,
    buyerEmail: booking.userId === creatorId ? creator!.email : session!.user.email,
    serviceTitle: booking.service.title,
    serviceCategory: booking.service.category,
    tierLabel: booking.tierLabel,
    unit: booking.unit as "day" | "week" | "month",
    startDateLabel: booking.startDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    endDateLabel: booking.endDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    price: Number(booking.price),
    currency: booking.currency,
    purchaseDateLabel: booking.createdAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    upgrade: booking.requiresUpgrade && booking.upgradeFromTier && booking.upgradeToTier && booking.upgradeAddOn
      ? { fromTier: booking.upgradeFromTier, toTier: booking.upgradeToTier, addOn: Number(booking.upgradeAddOn) }
      : undefined,
  });

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="MKT-${booking.id.slice(-8).toUpperCase()}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
