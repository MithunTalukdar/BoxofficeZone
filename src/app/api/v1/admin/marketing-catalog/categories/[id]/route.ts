import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  label: z.string().min(1).max(80).optional(),
  description: z.string().max(200).optional(),
  iconName: z.string().min(1).max(60).optional(),
  logoUrl: z.string().startsWith("data:image/").nullish(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color like #0177cf").optional(),
  order: z.number().int().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("marketing-catalog", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid category payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const { logoUrl, ...rest } = parsed.data;
  const updated = await prisma.marketingServiceCategory.update({
    where: { id },
    data: { ...rest, ...(logoUrl !== undefined ? { logoUrl: logoUrl ?? null } : {}) },
  });
  return NextResponse.json({ data: updated });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("marketing-catalog", "delete");
  if (error) return error;
  const { id } = await params;

  const category = await prisma.marketingServiceCategory.findUnique({ where: { id } });
  if (!category) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Category not found." } }, { status: 404 });
  }

  const serviceCount = await prisma.marketingService.count({ where: { category: category.key } });
  if (serviceCount > 0) {
    return NextResponse.json(
      { error: { code: "CATEGORY_NOT_EMPTY", message: `This category still has ${serviceCount} service(s). Move or delete them first.` } },
      { status: 400 },
    );
  }

  await prisma.marketingServiceCategory.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
