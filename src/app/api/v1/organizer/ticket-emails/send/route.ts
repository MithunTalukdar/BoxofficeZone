import { ticketScheduleVariables } from "@/lib/email-variables";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerMailOwner, getOrganizerFestival } from "@/lib/organizer-auth";
import { sendBroadcastEmail, substituteVariables } from "@/lib/server/broadcast-email";
import { EMAIL_REASON } from "@/lib/email-templates";
import { formatMoney } from "@/lib/currency";

const bodySchema = z.object({
  sendTo: z.string().min(1), // "all" or a TicketType id
  subject: z.string().trim().min(1).regex(/^[^\r\n]+$/),
  bodyHtml: z.string().trim().min(1),
});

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
  const { sendTo, subject, bodyHtml } = parsed.data;

  const organizerId = session!.user.id;
  const festival = await getOrganizerFestival(organizerId);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No festival found for this organizer." } }, { status: 404 });
  }

  let groupLabel: string;
  if (sendTo === "all") {
    groupLabel = "All Attendees";
  } else {
    const ticketType = await prisma.ticketType.findFirst({ where: { id: sendTo, festivalId: festival.id } });
    if (!ticketType) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Ticket type not found." } }, { status: 404 });
    }
    groupLabel = ticketType.name;
  }

  const orders = await prisma.ticketOrder.findMany({
    where: { festivalId: festival.id, status: "Confirmed", ...(sendTo === "all" ? {} : { ticketTypeId: sendTo }) },
    include: { ticketType: { select: { name: true, date: true, time: true } }, venue: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  const byBuyer = new Map<string, (typeof orders)[number]>();
  for (const o of orders) if (!byBuyer.has(o.buyerEmail.toLowerCase())) byBuyer.set(o.buyerEmail.toLowerCase(), o);
  const recipients = Array.from(byBuyer.values());

  if (recipients.length === 0) {
    return NextResponse.json({ error: { code: "NO_RECIPIENTS", message: "There are no attendees to send to." } }, { status: 400 });
  }

  const results = await Promise.allSettled(
    recipients.map((o) => {
      const vars = {
        "[Attendee Name]": o.buyerName,
        "[Ticket Type]": o.ticketType.name,
        "[Order ID]": o.bookingRef,
        "[Festival Name]": festival.name,
        ...ticketScheduleVariables(o, festival.location),
        "[Amount]": formatMoney(Number(o.total), o.currency),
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
  const sentCount = results.filter((r) => r.status === "fulfilled").length;
  const failedCount = results.length - sentCount;
  results.forEach((r) => {
    if (r.status === "rejected") console.error("Failed to send ticket broadcast email");
  });

  if (sentCount === 0) {
    return NextResponse.json({ error: { code: "SEND_FAILED", message: "Couldn't send the email. Please try again." } }, { status: 502 });
  }

  const log = await prisma.organizerEmailLog.create({
    data: {
      organizerId,
      source: "ticket",
      groupKey: sendTo,
      groupLabel,
      subject,
      bodyHtml,
      toLabel: groupLabel,
      recipientCount: sentCount,
      failedCount,
    },
  });

  return NextResponse.json({ data: { sent: sentCount, failed: failedCount, log } }, { status: 201 });
}
