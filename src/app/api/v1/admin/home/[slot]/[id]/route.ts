import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { isHomeSlotId } from "@/lib/home-slots";

const patchSchema = z.object({
  startAt: z.string().datetime().nullable().optional(),
  endAt: z.string().datetime().nullable().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ slot: string; id: string }> }) {
  const { error } = await requireChannelPermission("home-management", "edit");
  if (error) return error;

  const { slot, id } = await params;
  if (!isHomeSlotId(slot)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Unknown homepage slot." } }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const { startAt, endAt } = parsed.data;

  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM home_slot WHERE id = ${id} AND slot = ${slot} FOR UPDATE`;
    const row = await tx.homeSlot.findFirst({ where: { id, slot } });
    if (!row) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Not found in this slot." } }, { status: 404 });
    const start = startAt === undefined ? row.startAt : startAt && new Date(startAt);
    const end = endAt === undefined ? row.endAt : endAt && new Date(endAt);
    if (start && end && start > end)
      return NextResponse.json({ error: { code: "INVALID_WINDOW", message: "End date must be on or after start date." } }, { status: 400 });
    const updated = await tx.homeSlot.update({ where: { id }, data: { startAt: start, endAt: end } });
    return NextResponse.json({ data: updated });
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ slot: string; id: string }> }) {
  const { error } = await requireChannelPermission("home-management", "delete");
  if (error) return error;

  const { slot, id } = await params;
  if (!isHomeSlotId(slot)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Unknown homepage slot." } }, { status: 404 });
  }

  const row = await prisma.homeSlot.findUnique({ where: { id } });
  if (!row || row.slot !== slot) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Not found in this slot." } }, { status: 404 });
  }

  await prisma.homeSlot.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
