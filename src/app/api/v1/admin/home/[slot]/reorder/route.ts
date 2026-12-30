import { lockHomeSlot } from "@/lib/server/home-capacity";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { isHomeSlotId } from "@/lib/home-slots";

const patchSchema = z.object({ ids: z.array(z.string().min(1)) });

export async function PATCH(req: Request, { params }: { params: Promise<{ slot: string }> }) {
  const { error } = await requireChannelPermission("home-management", "edit");
  if (error) return error;

  const { slot } = await params;
  if (!isHomeSlotId(slot)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Unknown homepage slot." } }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const ids = parsed.data.ids;
  return prisma.$transaction(async tx => {
    await lockHomeSlot(tx, slot);
    const rows = await tx.homeSlot.findMany({ where: { slot }, select: { id: true } });
    const requested = new Set(ids);
    if (ids.length !== rows.length || requested.size !== ids.length || rows.some(row => !requested.has(row.id)))
      return NextResponse.json({ error: { message: "The selection changed. Refresh and try again." } }, { status: 409 });
    for (const [sortOrder, id] of ids.entries()) await tx.homeSlot.update({ where: { id }, data: { sortOrder } });
    return NextResponse.json({ data: { ok: true } });
  });
}
