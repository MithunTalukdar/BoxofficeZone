import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const bodySchema = z.object({
  hidden: z.boolean(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("reviews-moderation", "edit");
  if (error) return error;

  const { id } = await params;
  const review = await prisma.review.findUnique({ where: { id } });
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
    data: { hiddenByAdmin: parsed.data.hidden },
  });

  return NextResponse.json({ data: { id: updated.id, hiddenByAdmin: updated.hiddenByAdmin } });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("reviews-moderation", "delete");
  if (error) return error;

  const { id } = await params;
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Review not found." } }, { status: 404 });
  }

  await prisma.review.delete({ where: { id } });

  return NextResponse.json({ data: { id } });
}
