import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerMailOwner } from "@/lib/organizer-auth";
import { DEFAULT_TICKET_TEMPLATES, TICKET_EMAIL_STATUSES, type TicketEmailStatus } from "@/lib/ticket-email-defaults";

export async function GET() {
  const { session, error } = await requireOrganizerMailOwner();
  if (error) return error;

  const saved = await prisma.ticketEmailTemplate.findMany({ where: { organizerId: session!.user.id } });
  const savedMap = new Map(saved.map((t) => [t.status, t]));

  const templates = DEFAULT_TICKET_TEMPLATES.map((d) => {
    const row = savedMap.get(d.status);
    return {
      status: d.status,
      subject: row?.subject ?? d.subject,
      bodyHtml: row?.bodyHtml ?? d.bodyHtml,
      autoSend: row?.autoSend ?? d.autoSend,
    };
  });

  return NextResponse.json({ data: templates });
}

const bodySchema = z.object({
  status: z.enum(TICKET_EMAIL_STATUSES.map((s) => s.id) as [TicketEmailStatus, ...TicketEmailStatus[]]),
  subject: z.string().trim().min(1).regex(/^[^\r\n]+$/),
  bodyHtml: z.string().trim().min(1),
  autoSend: z.boolean(),
});

export async function PATCH(request: Request) {
  const { session, error } = await requireOrganizerMailOwner();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const { status, subject, bodyHtml, autoSend } = parsed.data;
  const organizerId = session!.user.id;

  const row = await prisma.ticketEmailTemplate.upsert({
    where: { organizerId_status: { organizerId, status } },
    create: { organizerId, status, subject, bodyHtml, autoSend },
    update: { subject, bodyHtml, autoSend },
  });

  return NextResponse.json({ data: row });
}
