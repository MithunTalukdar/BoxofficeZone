import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { createNotification } from "@/lib/notifications";
import { sendMarketingBookingApprovedEmail, sendMarketingBookingRejectedEmail } from "@/lib/server/marketing-booking-emails";

const patchSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  reviewNote: z.string().max(2000).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("marketing-requests", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid payload." } }, { status: 400 });
  }

  const existing = await prisma.marketingBooking.findUnique({
    where: { id },
    include: { service: true, user: { select: { name: true, email: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Booking not found." } }, { status: 404 });
  }

  const updated = await prisma.marketingBooking.update({
    where: { id },
    data: {
      status: parsed.data.status,
      reviewNote: parsed.data.reviewNote ?? null,
      reviewedAt: new Date(),
      reviewedById: session!.user.id,
    },
  });

  await logActivity(prisma, {
    action: parsed.data.status === "approved" ? "marketing.booking_approve" : "marketing.booking_reject",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "MarketingBooking",
    entityId: id,
    summary: `Admin ${parsed.data.status === "approved" ? "approved" : "rejected"} ${existing.user.name || existing.user.email}'s marketing booking for "${existing.service.title}"${parsed.data.reviewNote ? ` — "${parsed.data.reviewNote}"` : ""}.`,
    metadata: { userId: existing.userId, serviceId: existing.serviceId, status: parsed.data.status, reviewNote: parsed.data.reviewNote ?? null },
    request: requestMeta(await headers()),
  }).catch((err) => console.error("Failed to log marketing booking decision:", err));

  await createNotification(prisma, {
    userId: existing.userId,
    source: "Super Admin",
    title: parsed.data.status === "approved" ? "Marketing Booking Approved" : "Marketing Booking Rejected",
    body:
      parsed.data.status === "approved"
        ? `Your booking for "${existing.service.title}" has been approved.`
        : parsed.data.reviewNote
          ? `Your booking for "${existing.service.title}" was rejected: ${parsed.data.reviewNote}`
          : `Your booking for "${existing.service.title}" was rejected.`,
    audience: existing.role === "creator" ? "creator" : "organizer",
  });

  const buyer = { name: existing.user.name, email: existing.user.email };
  if (parsed.data.status === "approved") {
    await sendMarketingBookingApprovedEmail({ ...updated, service: { title: existing.service.title } }, buyer);
  } else {
    await sendMarketingBookingRejectedEmail({ ...updated, service: { title: existing.service.title } }, buyer, parsed.data.reviewNote ?? null);
  }

  return NextResponse.json({ data: updated });
}
