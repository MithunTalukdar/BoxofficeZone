import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  startAt: z.string().datetime().nullable().optional(),
  endAt: z.string().datetime().nullable().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("featured-content", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const { startAt, endAt } = parsed.data;

  const featured = await prisma.featuredFestival.update({
    where: { id },
    data: {
      ...(startAt !== undefined ? { startAt: startAt ? new Date(startAt) : null } : {}),
      ...(endAt !== undefined ? { endAt: endAt ? new Date(endAt) : null } : {}),
    },
  });

  return NextResponse.json({ data: featured });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("featured-content", "delete");
  if (error) return error;

  const { id } = await params;
  await prisma.featuredFestival.delete({ where: { id } });

  return NextResponse.json({ data: { id } });
}
