import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";

// Backs the organizer sidebar's "My Tickets" badge — a live count of buyer
// cancellation requests still awaiting THIS organizer's own decision
// (RefundRequest.status "pending_organizer"). Once the organizer approves
// and forwards a request, TicketOrder.cancellationStatus stays "Pending"
// (see docs/refund-system-plan.md's two-stage flow), but it moves to
// "pending_admin" and no longer needs the organizer's attention, so it
// drops out of this count.
export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("ticketing", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) return NextResponse.json({ data: { count: 0 } });

  const pendingOrders = await prisma.ticketOrder.findMany({
    where: { festivalId: festival.id, cancellationStatus: "Pending" },
    select: { id: true },
  });
  if (pendingOrders.length === 0) return NextResponse.json({ data: { count: 0 } });

  const count = await prisma.refundRequest.count({
    where: {
      entityType: "TicketOrder",
      entityId: { in: pendingOrders.map((o) => o.id) },
      status: "pending_organizer",
    },
  });

  return NextResponse.json({ data: { count } });
}
