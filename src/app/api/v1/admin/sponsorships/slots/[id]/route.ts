import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  startAt: z.string().datetime().nullable().optional(),
  endAt: z.string().datetime().nullable().optional(),
  imageOverride: z.string().trim().nullable().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("sponsorships", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const b = parsed.data;

  const existing = await prisma.sponsorshipSlot.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Slot entry not found." } }, { status: 404 });
  }

  await prisma.sponsorshipSlot.update({
    where: { id },
    data: {
      ...(b.startAt !== undefined ? { startAt: b.startAt ? new Date(b.startAt) : null } : {}),
      ...(b.endAt !== undefined ? { endAt: b.endAt ? new Date(b.endAt) : null } : {}),
      ...(b.imageOverride !== undefined ? { imageOverride: b.imageOverride || null } : {}),
    },
  });

  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("sponsorships", "delete");
  if (error) return error;
  const { id } = await params;

  await prisma.sponsorshipSlot.delete({ where: { id } }).catch(() => null);

  return NextResponse.json({ data: { ok: true } });
}
