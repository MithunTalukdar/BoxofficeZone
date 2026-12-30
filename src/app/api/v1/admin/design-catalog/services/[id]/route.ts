import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const AUDIENCE = ["creator", "organizer", "both"] as const;

const patchSchema = z.object({
  categoryId: z.string().min(1).optional(),
  title: z.string().min(1).max(80).optional(),
  tagline: z.string().min(1).max(160).optional(),
  description: z.string().min(1).max(2000).optional(),
  deliverables: z.array(z.string().min(1).max(120)).max(20).optional(),
  turnaround: z.string().min(1).max(60).optional(),
  priceFrom: z.number().int().min(0).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color like #0177cf").optional(),
  imageUrl: z.string().startsWith("data:image/").optional().nullable(),
  recommended: z.boolean().optional(),
  audience: z.enum(AUDIENCE).optional(),
  order: z.number().int().optional(),
  active: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("design-catalog", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid service payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  if (parsed.data.categoryId) {
    const category = await prisma.serviceCategory.findUnique({ where: { id: parsed.data.categoryId } });
    if (!category) {
      return NextResponse.json(
        { error: { code: "INVALID_CATEGORY", message: "Category not found." } },
        { status: 400 },
      );
    }
  }

  const updated = await prisma.service.update({ where: { id }, data: parsed.data });
  return NextResponse.json({ data: updated });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("design-catalog", "delete");
  if (error) return error;
  const { id } = await params;

  await prisma.service.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
