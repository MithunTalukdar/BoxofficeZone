import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  platform: z.string().trim().min(1).max(60).optional(),
  icon: z.string().trim().min(1).max(120).optional(),
  url: z.string().trim().min(1).max(500).optional(),
  color: z.string().trim().max(20).optional().nullable(),
  active: z.boolean().optional(),
  order: z.coerce.number().int().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("social-media", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const existing = await prisma.socialMediaLink.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Social media link not found." } }, { status: 404 });
  }

  await prisma.socialMediaLink.update({
    where: { id },
    data: {
      ...(b.platform !== undefined ? { platform: b.platform } : {}),
      ...(b.icon !== undefined ? { icon: b.icon } : {}),
      ...(b.url !== undefined ? { url: b.url } : {}),
      ...(b.color !== undefined ? { color: b.color || null } : {}),
      ...(b.active !== undefined ? { active: b.active } : {}),
      ...(b.order !== undefined ? { order: b.order } : {}),
    },
  });

  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("social-media", "delete");
  if (error) return error;
  const { id } = await params;

  await prisma.socialMediaLink.delete({ where: { id } }).catch(() => null);

  return NextResponse.json({ data: { ok: true } });
}
