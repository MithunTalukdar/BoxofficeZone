import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  discountPercent: z.number().min(0).max(100).optional(),
  role: z.enum(["creator", "organizer", "both"]).optional(),
  userId: z.string().min(1).optional().nullable(),
  maxRedemptions: z.number().int().min(1).optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  status: z.enum(["active", "disabled"]).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("membership-coupons", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid coupon payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const { expiresAt, userId, ...rest } = parsed.data;

  if (userId) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: { code: "INVALID_USER", message: "User not found." } }, { status: 400 });
    }
  }

  const updated = await prisma.membershipCoupon.update({
    where: { id },
    data: {
      ...rest,
      ...(parsed.data.userId !== undefined ? { userId: userId || null } : {}),
      ...(expiresAt !== undefined ? { expiresAt: expiresAt ? new Date(expiresAt) : null } : {}),
    },
    include: { user: { select: { name: true, email: true } } },
  });

  return NextResponse.json({
    data: {
      id: updated.id,
      code: updated.code,
      discountPercent: Number(updated.discountPercent),
      role: updated.role,
      userId: updated.userId,
      user: updated.user,
      maxRedemptions: updated.maxRedemptions,
      currentRedemptions: updated.currentRedemptions,
      expiresAt: updated.expiresAt ? updated.expiresAt.toISOString() : null,
      status: updated.status,
      createdAt: updated.createdAt.toISOString(),
    },
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("membership-coupons", "delete");
  if (error) return error;
  const { id } = await params;

  await prisma.membershipCoupon.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
