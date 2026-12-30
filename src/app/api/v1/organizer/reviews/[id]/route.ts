import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";

const bodySchema = z.object({
  reply: z.string().optional(),
  visible: z.boolean().optional(),
});

async function requireOwnedReview(id: string, organizerId: string) {
  const festival = await getOrganizerFestival(organizerId);
  if (!festival) return null;
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review || review.festivalId !== festival.id) return null;
  return review;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "manage");
  if (error) return error;

  const { id } = await params;
  const review = await requireOwnedReview(id, organizerId);
  if (!review) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Review not found." } }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const updated = await prisma.review.update({
    where: { id },
    data: {
      ...(parsed.data.reply !== undefined ? { response: parsed.data.reply, responseDate: new Date() } : {}),
      ...(parsed.data.visible !== undefined ? { hiddenByOrganizer: !parsed.data.visible } : {}),
    },
    include: { festival: { select: { name: true } } },
  });

  if (parsed.data.reply !== undefined && parsed.data.reply.trim().length > 0) {
    const title = `${updated.festival.name} replied to your review`;
    const body = `"${parsed.data.reply.trim()}"`;
    await createNotification(prisma, {
      userId: review.creatorId,
      source: "Festival",
      title,
      body,
      audience: "creator",
      category: "testimonials",
    });
    if (await isNotificationCategoryEnabled(prisma, review.creatorId, "creator", "testimonials")) {
      const creator = await prisma.user.findUnique({ where: { id: review.creatorId }, select: { email: true } });
      if (creator?.email) {
        await sendEmail({
          to: (await getNotificationEmail(prisma, review.creatorId, "creator")) ?? creator.email,
          subject: title,
          html: adminAlertEmail({ title, body }),
        }).catch((err) => console.error("Failed to send review-reply email:", err));
      }
    }
  }

  return NextResponse.json({ data: { id: updated.id } });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "manage");
  if (error) return error;

  const { id } = await params;
  const review = await requireOwnedReview(id, organizerId);
  if (!review) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Review not found." } }, { status: 404 });
  }

  await prisma.review.delete({ where: { id } });

  return NextResponse.json({ data: { id } });
}
