import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  message: z.string().trim().min(1).max(200).optional(),
  source: z.string().trim().min(1).max(60).optional(),
  audience: z.enum(["all", "creators", "organizers"]).optional(),
  link: z.string().optional().nullable(),
  startAt: z.coerce.date().optional(),
  endAt: z.coerce.date().optional().nullable(),
  disabled: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("alerts", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Announcement not found." } }, { status: 404 });
  }

  const nextStartAt = b.startAt ?? existing.startAt;
  const nextEndAt = b.endAt !== undefined ? b.endAt : existing.endAt;
  if (nextEndAt && nextEndAt <= nextStartAt) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "End time must be after the start time." } }, { status: 400 });
  }

  await prisma.announcement.update({
    where: { id },
    data: {
      ...(b.message !== undefined ? { message: b.message } : {}),
      ...(b.source !== undefined ? { source: b.source } : {}),
      ...(b.audience !== undefined ? { audience: b.audience } : {}),
      ...(b.link !== undefined ? { link: b.link || null } : {}),
      ...(b.startAt !== undefined ? { startAt: b.startAt } : {}),
      ...(b.endAt !== undefined ? { endAt: b.endAt } : {}),
      ...(b.disabled !== undefined ? { disabled: b.disabled } : {}),
    },
  });

  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("alerts", "delete");
  if (error) return error;
  const { id } = await params;

  await prisma.announcement.delete({ where: { id } }).catch(() => null);

  return NextResponse.json({ data: { ok: true } });
}
