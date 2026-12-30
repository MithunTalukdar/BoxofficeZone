import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  festivalId: z.string().min(1).optional(),
  mediaType: z.enum(["video", "photo"]).optional(),
  videoUrl: z.string().min(1).nullable().optional(),
  photoUrl: z.string().min(1).nullable().optional(),
  descriptionOverride: z.string().nullable().optional(),
  badges: z.array(z.string().min(1).max(40)).max(6).optional(),
  isActive: z.boolean().optional(),
  startAt: z.string().datetime().nullable().optional(),
  endAt: z.string().datetime().nullable().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("home-management", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const b = parsed.data;

  const row = await prisma.$transaction(async (tx) => {
    if (b.isActive) {
      await tx.homeSpotlight.updateMany({ where: { isActive: true, id: { not: id } }, data: { isActive: false } });
    }
    return tx.homeSpotlight.update({
      where: { id },
      data: {
        ...(b.festivalId !== undefined ? { festivalId: b.festivalId } : {}),
        ...(b.mediaType !== undefined ? { mediaType: b.mediaType } : {}),
        ...(b.videoUrl !== undefined ? { videoUrl: b.videoUrl || null } : {}),
        ...(b.photoUrl !== undefined ? { photoUrl: b.photoUrl || null } : {}),
        ...(b.descriptionOverride !== undefined ? { descriptionOverride: b.descriptionOverride || null } : {}),
        ...(b.badges !== undefined ? { badges: b.badges } : {}),
        ...(b.isActive !== undefined ? { isActive: b.isActive } : {}),
        ...(b.startAt !== undefined ? { startAt: b.startAt ? new Date(b.startAt) : null } : {}),
        ...(b.endAt !== undefined ? { endAt: b.endAt ? new Date(b.endAt) : null } : {}),
      },
    });
  });

  return NextResponse.json({ data: row });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("home-management", "delete");
  if (error) return error;

  const { id } = await params;
  await prisma.homeSpotlight.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
