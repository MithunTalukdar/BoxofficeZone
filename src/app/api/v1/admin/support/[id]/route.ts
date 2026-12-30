import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { TICKET_STATUSES } from "@/lib/support-tickets";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("support", "view");
  if (error) return error;

  const { id } = await params;
  const ticket = await prisma.supportTicket.findUnique({
    where: { id },
    include: {
      messages: { orderBy: { createdAt: "asc" }, include: { attachments: true } },
      requester: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          image: true,
          creatorProfile: { select: { username: true } },
          organizerProfile: { select: { orgName: true } },
        },
      },
    },
  });

  if (!ticket) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Ticket not found." } }, { status: 404 });
  }

  if (ticket.unreadForAdmin) {
    await prisma.supportTicket.update({ where: { id }, data: { unreadForAdmin: false } });
    ticket.unreadForAdmin = false;
  }

  return NextResponse.json({ data: { ticket } });
}

const patchSchema = z.object({
  status: z.enum(TICKET_STATUSES),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("support", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const updated = await prisma.supportTicket.update({
    where: { id },
    data: { status: parsed.data.status, unreadForRequester: true, unreadForAdmin: false },
    select: { id: true, status: true, subject: true, seq: true, requesterId: true, submitterType: true },
  });

  const audience = updated.submitterType === "organizer" ? "organizer" : "creator";
  const category = audience === "organizer" ? "system_message_update" : "system_messages";
  const title = "Support Ticket Updated";
  const body = `Your ticket "${updated.subject}" (SPT-${1000 + updated.seq}) is now marked as ${updated.status}.`;

  await createNotification(prisma, {
    userId: updated.requesterId,
    source: "Super Admin",
    title,
    body,
    audience,
    category,
  });

  if (await isNotificationCategoryEnabled(prisma, updated.requesterId, audience, category)) {
    const requester = await prisma.user.findUnique({ where: { id: updated.requesterId }, select: { email: true } });
    if (requester?.email) {
      await sendEmail({
        to: (await getNotificationEmail(prisma, updated.requesterId, audience)) ?? requester.email,
        subject: title,
        html: adminAlertEmail({ title, body }),
      }).catch((err) => console.error("Failed to send support-ticket-updated email:", err));
    }
  }

  return NextResponse.json({ data: updated });
}
