import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  image: z.string().trim().min(1).optional(),
  link: z.string().trim().max(500).optional().nullable(),
  isOnHome: z.boolean().optional(),
  order: z.coerce.number().int().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("brand-logos", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const existing = await prisma.brandLogo.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Brand logo not found." } }, { status: 404 });
  }

  await prisma.brandLogo.update({
    where: { id },
    data: {
      ...(b.name !== undefined ? { name: b.name } : {}),
      ...(b.image !== undefined ? { image: b.image } : {}),
      ...(b.link !== undefined ? { link: b.link || null } : {}),
      ...(b.isOnHome !== undefined ? { isOnHome: b.isOnHome } : {}),
      ...(b.order !== undefined ? { order: b.order } : {}),
    },
  });

  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("brand-logos", "delete");
  if (error) return error;
  const { id } = await params;

  await prisma.brandLogo.delete({ where: { id } }).catch(() => null);

  return NextResponse.json({ data: { ok: true } });
}
