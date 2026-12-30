import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  label: z.string().trim().min(1).max(60).optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("review-criteria", "edit");
  if (error) return error;

  const { id } = await params;
  const existing = await prisma.reviewCriterion.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Rating category not found." } }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const updated = await prisma.reviewCriterion.update({ where: { id }, data: parsed.data });
  return NextResponse.json({ data: updated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("review-criteria", "delete");
  if (error) return error;

  const { id } = await params;
  const existing = await prisma.reviewCriterion.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Rating category not found." } }, { status: 404 });
  }

  // Historical reviews keep whatever value they already recorded under this
  // key inside their categoryRatings JSON blob — deleting the criterion just
  // means it stops appearing on new forms/displays, nothing to cascade.
  await prisma.reviewCriterion.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
