import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";
import {
  MAX_TICKET_ATTACHMENTS,
  MAX_TICKET_ATTACHMENT_SIZE_MB,
  attachmentSchema,
  isDataUrlTooLarge,
} from "@/lib/support-tickets";

const bodySchema = z.object({
  body: z.string().min(1).max(6000),
  attachments: z.array(attachmentSchema).max(MAX_TICKET_ATTACHMENTS).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  const { id } = await params;
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket || ticket.requesterId !== session.user.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Ticket not found." } }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  for (const a of b.attachments ?? []) {
    if (isDataUrlTooLarge(a.url, MAX_TICKET_ATTACHMENT_SIZE_MB)) {
      return NextResponse.json(
        { error: { code: "ATTACHMENT_TOO_LARGE", message: `"${a.fileName}" exceeds the ${MAX_TICKET_ATTACHMENT_SIZE_MB} MB size limit.` } },
        { status: 400 },
      );
    }
  }

  const [, updated] = await prisma.$transaction([
    prisma.supportTicketMessage.create({
      data: {
        ticketId: ticket.id,
        senderType: "user",
        senderId: session.user.id,
        body: b.body,
        attachments: b.attachments?.length
          ? { create: b.attachments.map(a => ({ fileName: a.fileName, fileType: a.fileType, fileSize: a.fileSize, url: a.url })) }
          : undefined,
      },
    }),
    prisma.supportTicket.update({
      where: { id: ticket.id },
      data: { status: "In Progress", unreadForAdmin: true },
      include: { messages: { orderBy: { createdAt: "asc" }, include: { attachments: true } } },
    }),
  ]);

  return NextResponse.json({ data: { ticket: updated } }, { status: 201 });
}
