import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { buildInvoiceForBooking } from "@/lib/server/booking-confirmation";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  // Tickets are looked up by buyer email — the ACTING creator's, so a team
  // member with Tickets access sees the creator's tickets, not their own.
  const { creator, error } = await requireCreatorAccess("tickets", "view");
  if (error) return error;

  const { id } = await params;
  const order = await prisma.ticketOrder.findUnique({
    where: { id },
    select: { bookingRef: true, festivalId: true, buyerEmail: true },
  });
  if (!order || order.buyerEmail.toLowerCase() !== creator!.email.toLowerCase()) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Ticket not found." } }, { status: 404 });
  }

  const invoice = await buildInvoiceForBooking(order.bookingRef, order.festivalId);
  if (!invoice) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Ticket not found." } }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(invoice.pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="invoice-${order.bookingRef}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
