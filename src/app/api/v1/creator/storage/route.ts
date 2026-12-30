import { NextResponse } from "next/server";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { getCreatorStorageQuota } from "@/lib/server/creator-storage";

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("projects", "view");
  if (error) return error;

  const quota = await getCreatorStorageQuota(creatorId!);
  return NextResponse.json({
    data: {
      tier: quota.tier,
      tierGB: quota.tierGB,
      bonusGB: quota.bonusGB,
      totalGB: quota.totalGB,
      unlimited: quota.unlimited,
      usedMB: quota.usedMB,
      remainingMB: Number.isFinite(quota.remainingMB) ? quota.remainingMB : null,
      freeUpOnDelete: quota.freeUpOnDelete,
    },
  });
}
