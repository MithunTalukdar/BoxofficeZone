import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  sortOrder: z.coerce.number().int().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("project-taxonomy", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const existing = await prisma.projectCategoryOption.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Category not found." } }, { status: 404 });
  }

  if (b.name !== undefined && b.name !== existing.name) {
    // Names only have to be unique within the same project type.
    const dup = await prisma.projectCategoryOption.findFirst({ where: { projectTypeId: existing.projectTypeId, name: b.name, NOT: { id } } });
    if (dup) {
      return NextResponse.json({ error: { code: "CONFLICT", message: "A category with this name already exists for this project type." } }, { status: 409 });
    }
  }

  await prisma.projectCategoryOption.update({
    where: { id },
    data: {
      ...(b.name !== undefined ? { name: b.name } : {}),
      ...(b.sortOrder !== undefined ? { sortOrder: b.sortOrder } : {}),
    },
  });

  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("project-taxonomy", "delete");
  if (error) return error;
  const { id } = await params;

  await prisma.projectCategoryOption.delete({ where: { id } }).catch(() => null);

  return NextResponse.json({ data: { ok: true } });
}
