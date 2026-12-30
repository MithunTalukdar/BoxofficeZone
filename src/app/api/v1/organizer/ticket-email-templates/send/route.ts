import { ticketScheduleVariables } from "@/lib/email-variables";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerMailOwner, getOrganizerFestival } from "@/lib/organizer-auth";
import { sendBroadcastEmail, substituteVariables } from "@/lib/server/broadcast-email";
import { EMAIL_REASON } from "@/lib/email-templates";
import { formatMoney } from "@/lib/currency";
import { TICKET_EMAIL_STATUSES, type TicketEmailStatus } from "@/lib/ticket-email-defaults";

const bodySchema = z.object({
  status: z.enum(TICKET_EMAIL_STATUSES.map((s) => s.id) as [TicketEmailStatus, ...TicketEmailStatus[]]),
  subject: z.string().trim().min(1).regex(/^[^\r\n]+$/),
  bodyHtml: z.string().trim().min(1),
});

// Manual "Send" for a status template (shown when autoSend is off) —
// dispatches whatever's currently in the editor right now to every attendee
// currently holding that status, one email per buyer (a multi-line booking
// only gets one). Bypasses the autoSend toggle entirely.
export async function POST(request: Request) {
  const { session, error } = await requireOrganizerMailOwner();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const { status, subject, bodyHtml } = parsed.data;

  const festival = await getOrganizerFestival(session!.user.id);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No festival found for this organizer." } }, { status: 404 });
  }

  const orders = await prisma.ticketOrder.findMany({
    where: {
      festivalId: festival.id,
      // Same split the automatic emails use: a full buyer cancellation is "Cancelled", an organizer
      // refund is "Refunded", and anything with tickets still left is "Partially Refunded".
      ...(status === "Confirmation"
        ? { status: "Confirmed" }
        : status === "Partially Refunded"
          ? { status: "Partially Refunded" }
          : status === "Cancelled"
            ? { OR: [{ status: "Cancelled" }, { status: "Refunded", cancelledAt: { not: null } }] }
            : { status: "Refunded", cancelledAt: null }),
    },
    include: { ticketType: { select: { name: true, date: true, time: true } }, venue: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  const byBuyer = new Map<string, (typeof orders)[number]>();
  for (const o of orders) if (!byBuyer.has(o.buyerEmail.toLowerCase())) byBuyer.set(o.buyerEmail.toLowerCase(), o);
  const recipients = Array.from(byBuyer.values());

  if (recipients.length === 0) {
    return NextResponse.json({ error: { code: "NO_RECIPIENTS", message: "No attendees currently have this status." } }, { status: 400 });
  }

  const results = await Promise.allSettled(
    recipients.map((o) => {
      const vars = {
        "[Attendee Name]": o.buyerName,
        "[Ticket Type]": o.ticketType.name,
        "[Order ID]": o.bookingRef,
        "[Festival Name]": festival.name,
        ...ticketScheduleVariables(o, festival.location),
        "[Amount]": formatMoney(Number(status === "Confirmation" ? o.total : (o.refundAmount ?? o.total)), o.currency),
      };
      return sendBroadcastEmail({
        to: o.buyerEmail,
        subject: substituteVariables(subject, vars),
        bodyHtml: substituteVariables(bodyHtml, vars, "html"),
        festivalName: festival.name,
        festivalId: festival.id,
        footerReason: EMAIL_REASON.ticket,
      });
    }),
  );
  const sent = results.filter((r) => r.status === "fulfilled").length;

  return NextResponse.json({ data: { sent, failed: recipients.length - sent, total: recipients.length } });
}
