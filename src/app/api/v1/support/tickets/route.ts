import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import {
  MAX_TICKET_ATTACHMENTS,
  MAX_TICKET_ATTACHMENT_SIZE_MB,
  attachmentSchema,
  isDataUrlTooLarge,
  SUBMITTER_TYPES,
} from "@/lib/support-tickets";

const bodySchema = z.object({
  subject: z.string().min(1).max(200),
  category: z.string().min(1).max(60),
  priority: z.enum(["Low", "Medium", "High"]),
  description: z.string().min(1).max(6000),
  submitterType: z.enum(SUBMITTER_TYPES),
  attachments: z.array(attachmentSchema).max(MAX_TICKET_ATTACHMENTS).optional(),
});

export async function GET(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const submitterType = searchParams.get("submitterType");

  const tickets = await prisma.supportTicket.findMany({
    where: {
      requesterId: session.user.id,
      ...(submitterType ? { submitterType } : {}),
    },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: { attachments: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ data: { tickets } });
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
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

  const ticket = await prisma.supportTicket.create({
    data: {
      subject: b.subject,
      category: b.category,
      priority: b.priority,
      status: "Raised",
      submitterType: b.submitterType,
      requesterId: session.user.id,
      messages: {
        create: {
          senderType: "user",
          senderId: session.user.id,
          body: b.description,
          attachments: b.attachments?.length
            ? { create: b.attachments.map(a => ({ fileName: a.fileName, fileType: a.fileType, fileSize: a.fileSize, url: a.url })) }
            : undefined,
        },
      },
    },
    include: { messages: { include: { attachments: true } } },
  });

  await createNotification(prisma, {
    userId: session.user.id,
    source: "System",
    title: "Support Ticket Received",
    body: `Your ticket "${b.subject}" (SPT-${1000 + ticket.seq}) has been received. We'll respond within 24 hours.`,
    audience: b.submitterType,
  });

  return NextResponse.json({ data: { ticket } }, { status: 201 });
}
