import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { buildAdmissionTicketForOrder } from "@/lib/server/booking-confirmation";

// The printable admission ticket for one order — festival + BoxOfficeZone
// branding, attendee, ticket type, price, date/time/venue, number of persons
// admitted and the ticket ID (no barcode/QR).
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("attendees", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId!);
  const { id } = await params;
  const order = festival
    ? await prisma.ticketOrder.findUnique({ where: { id }, include: { ticketType: true, venue: true } })
    : null;
  if (!festival || !order || order.festivalId !== festival.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Ticket not found." } }, { status: 404 });
  }

  const pdf = await buildAdmissionTicketForOrder(order, festival);

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="ticket-${order.bookingRef}.pdf"`,
    },
  });
}
