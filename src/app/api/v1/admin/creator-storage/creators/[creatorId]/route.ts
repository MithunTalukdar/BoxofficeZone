import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getCreatorStorageQuota } from "@/lib/server/creator-storage";

// Full profile behind the admin "Grant Bonus Storage" modal — mirrors
// GET /api/v1/admin/payouts/organizer/[id]'s drill-down pattern.
export async function GET(_req: Request, { params }: { params: Promise<{ creatorId: string }> }) {
  const { error } = await requireChannelPermission("video-storage", "view");
  if (error) return error;
  const { creatorId } = await params;

  const creator = await prisma.user.findUnique({ where: { id: creatorId }, select: { id: true, name: true, email: true } });
  if (!creator) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Creator not found." } }, { status: 404 });
  }

  const [quota, grant, projectCount] = await Promise.all([
    getCreatorStorageQuota(creatorId),
    prisma.creatorStorageGrant.findUnique({ where: { userId: creatorId } }),
    prisma.project.count({ where: { creatorId } }),
  ]);

  return NextResponse.json({
    data: {
      creator,
      quota: { ...quota, remainingMB: Number.isFinite(quota.remainingMB) ? quota.remainingMB : null },
      grant,
      projectCount,
    },
  });
}
