import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { buildAdmissionTicketForOrder } from "@/lib/server/booking-confirmation";

// The printable admission ticket for one of the signed-in creator's own ticket
// orders (the same ticket that is emailed with the invoice after purchase).
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  // Tickets are looked up by buyer email — the ACTING creator's, so a team
  // member with Tickets access sees the creator's tickets, not their own.
  const { creator, error } = await requireCreatorAccess("tickets", "view");
  if (error) return error;

  const { id } = await params;
  const order = await prisma.ticketOrder.findUnique({
    where: { id },
    include: { ticketType: true, venue: true, festival: true },
  });
  if (!order || order.buyerEmail.toLowerCase() !== creator!.email.toLowerCase()) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Ticket not found." } }, { status: 404 });
  }

  const pdf = await buildAdmissionTicketForOrder(order, order.festival);

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="ticket-${order.bookingRef}.pdf"`,
    },
  });
}
