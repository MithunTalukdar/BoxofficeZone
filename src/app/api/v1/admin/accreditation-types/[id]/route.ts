import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const hexColor = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color like #0177cf");

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  subtitle: z.string().trim().max(160).optional().nullable(),
  logo: z.string().trim().optional().nullable(),
  accentColorFrom: hexColor.optional(),
  accentColorTo: hexColor.optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("accreditation-types", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  await prisma.accreditationType.update({
    where: { id },
    data: {
      ...(b.name !== undefined ? { name: b.name } : {}),
      ...(b.subtitle !== undefined ? { subtitle: b.subtitle || null } : {}),
      ...(b.logo !== undefined ? { logo: b.logo || null } : {}),
      ...(b.accentColorFrom !== undefined ? { accentColorFrom: b.accentColorFrom } : {}),
      ...(b.accentColorTo !== undefined ? { accentColorTo: b.accentColorTo } : {}),
      ...(b.sortOrder !== undefined ? { sortOrder: b.sortOrder } : {}),
    },
  });

  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("accreditation-types", "delete");
  if (error) return error;

  const { id } = await params;
  await prisma.accreditationType.delete({ where: { id } });

  return NextResponse.json({ data: { ok: true } });
}
