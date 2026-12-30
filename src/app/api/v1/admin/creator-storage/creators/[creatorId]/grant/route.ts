import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { notifyUser } from "@/lib/server/admin-video-notify";
import { setCreatorStorageBonus } from "@/lib/server/creator-storage";

const bodySchema = z.object({
  bonusGB: z.number().int().min(0).max(100_000),
  note: z.string().trim().max(500).optional(),
  notify: z.boolean().optional(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ creatorId: string }> }) {
  const { session, error } = await requireChannelPermission("video-storage", "edit");
  if (error) return error;
  const { creatorId } = await params;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  const creator = await prisma.user.findUnique({ where: { id: creatorId }, select: { id: true, name: true } });
  if (!creator) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Creator not found." } }, { status: 404 });
  }

  const admin = session!.user;
  const grant = await setCreatorStorageBonus(prisma, creatorId, { bonusGB: b.bonusGB, adminId: admin.id, adminName: admin.name, note: b.note });

  await logActivity(prisma, {
    action: "admin.creator_storage_grant",
    actor: { id: admin.id, role: "admin", name: admin.name, email: admin.email },
    entityType: "CreatorStorageGrant",
    entityId: grant.id,
    summary: `${admin.name} set ${creator.name}'s bonus video storage to ${b.bonusGB} GB.`,
    metadata: { bonusGB: b.bonusGB, note: b.note ?? null },
    request: requestMeta(await headers()),
  });

  if (b.notify !== false && b.bonusGB > 0) {
    await notifyUser({
      userId: creatorId,
      audience: "creator",
      adminId: admin.id,
      title: "Extra Video Storage Granted",
      body: `You've been granted an extra ${b.bonusGB} GB of project video storage by the BoxOfficeZone team.${b.note ? ` Note: ${b.note}` : ""}`,
      link: "/creator-dashboard?section=my-projects",
    });
  }

  return NextResponse.json({ data: grant });
}
