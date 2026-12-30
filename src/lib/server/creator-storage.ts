import { prisma } from "@/lib/auth";
import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { getPlatformSettings } from "@/lib/platform-settings";

type DbClient = PrismaClient | Prisma.TransactionClient;

export type CreatorStorageTier = "free" | "pro" | "premium";

// Fallback defaults if the platform_setting row somehow has nulls for the
// two non-unlimited tiers (shouldn't happen — the Prisma column defaults
// already cover this — kept only as a last-resort safety net).
const FALLBACK_TIER_GB: Record<CreatorStorageTier, number | null> = {
  free: 5,
  pro: 30,
  premium: null,
};

export type CreatorStorageSettings = {
  freeGB: number | null;
  proGB: number | null;
  premiumGB: number | null;
  freeUpOnDelete: boolean;
};

export async function getCreatorStorageSettings(db: DbClient = prisma): Promise<CreatorStorageSettings> {
  const s = await getPlatformSettings(db);
  return {
    freeGB: s.creatorStorageFreeGB ?? FALLBACK_TIER_GB.free,
    proGB: s.creatorStorageProGB ?? FALLBACK_TIER_GB.pro,
    premiumGB: s.creatorStoragePremiumGB,
    freeUpOnDelete: s.creatorStorageFreeUpOnDelete,
  };
}

export async function setCreatorStorageSettings(
  db: DbClient,
  input: { freeGB: number | null; proGB: number | null; premiumGB: number | null; freeUpOnDelete: boolean },
) {
  return db.platformSetting.upsert({
    where: { id: "singleton" },
    create: {
      id: "singleton",
      creatorStorageFreeGB: input.freeGB,
      creatorStorageProGB: input.proGB,
      creatorStoragePremiumGB: input.premiumGB,
      creatorStorageFreeUpOnDelete: input.freeUpOnDelete,
    },
    update: {
      creatorStorageFreeGB: input.freeGB,
      creatorStorageProGB: input.proGB,
      creatorStoragePremiumGB: input.premiumGB,
      creatorStorageFreeUpOnDelete: input.freeUpOnDelete,
    },
  });
}

function tierGB(tier: string, settings: CreatorStorageSettings): number | null {
  if (tier === "pro") return settings.proGB;
  if (tier === "premium") return settings.premiumGB;
  return settings.freeGB;
}

export async function ensureCreatorStorageGrant(userId: string, db: DbClient = prisma) {
  const existing = await db.creatorStorageGrant.findUnique({ where: { userId } });
  if (existing) return existing;
  return db.creatorStorageGrant.create({ data: { userId } });
}

export async function setCreatorStorageBonus(
  db: DbClient,
  userId: string,
  input: { bonusGB: number; adminId: string; adminName: string; note?: string },
) {
  await ensureCreatorStorageGrant(userId, db);
  return db.creatorStorageGrant.update({
    where: { userId },
    data: {
      bonusGB: input.bonusGB,
      grantedByAdminId: input.adminId,
      grantedByAdminName: input.adminName,
      adminNote: input.note ?? null,
    },
  });
}

export type CreatorStorageQuota = {
  tier: CreatorStorageTier;
  tierGB: number | null;
  bonusGB: number;
  totalGB: number | null; // null = unlimited
  unlimited: boolean;
  usedMB: number;
  remainingMB: number; // Infinity when unlimited
  freeUpOnDelete: boolean;
};

// The creator's real, server-authoritative storage quota — tier default (as
// currently configured by the admin) plus any individual bonus grant, and
// the "used" figure computed the way the admin has chosen: a live sum of
// their existing projects' video sizes (frees up on delete) or a cumulative
// lifetime counter that never decreases (see User.creatorStorageUsedMB).
export async function getCreatorStorageQuota(creatorId: string, db: DbClient = prisma): Promise<CreatorStorageQuota> {
  const [user, grant, settings, projects, issuedAssets] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: creatorId }, select: { creatorMembership: true, creatorStorageUsedMB: true } }),
    db.creatorStorageGrant.findUnique({ where: { userId: creatorId } }),
    getCreatorStorageSettings(db),
    db.project.findMany({ where: { creatorId }, select: { trailerUrl: true, mainProjectUrl: true, trailerSizeMB: true, mainFileSizeMB: true } }),
    db.videoAsset.findMany({ where: { ownerUserId: creatorId, purpose: { in: ["project", "project-pending"] } }, select: { id: true, sizeMB: true } }),
  ]);

  const tier = (user.creatorMembership === "pro" || user.creatorMembership === "premium" ? user.creatorMembership : "free") as CreatorStorageTier;
  const gb = tierGB(tier, settings);
  const bonusGB = grant?.bonusGB ?? 0;
  const totalGB = gb === null ? null : gb + bonusGB;
  const unlimited = totalGB === null;

  const liveSumMB = projects.reduce((sum, p) => sum + (p.trailerSizeMB ?? 0) + (p.mainFileSizeMB ?? 0), 0);
  const pendingMB = issuedAssets
    .filter((asset) => !projects.some((p) => (p.trailerUrl?.includes(asset.id) ?? false) || (p.mainProjectUrl?.includes(asset.id) ?? false)))
    .reduce((sum, asset) => sum + asset.sizeMB, 0);
  const usedMB = settings.freeUpOnDelete ? liveSumMB + pendingMB : Number(user.creatorStorageUsedMB);

  const remainingMB = unlimited ? Infinity : Math.max(0, totalGB * 1024 - usedMB);

  return { tier, tierGB: gb, bonusGB, totalGB, unlimited, usedMB, remainingMB, freeUpOnDelete: settings.freeUpOnDelete };
}

// Called on every successful video upload (see
// src/app/api/v1/creator/video-upload/route.ts) — the monotonic lifetime
// counter always accumulates regardless of the freeUpOnDelete setting, so
// switching that setting later has an accurate "addition mode" total to
// fall back to immediately rather than starting from zero.
export async function incrementCreatorStorageUsed(userId: string, deltaMB: number, db: DbClient = prisma) {
  if (deltaMB <= 0) return;
  await db.user.update({ where: { id: userId }, data: { creatorStorageUsedMB: { increment: deltaMB } } });
}

// Only for an upload that never delivered any bytes — quota is charged when
// the upload is issued, before the file reaches Bunny.
export async function refundCreatorStorageUsed(userId: string, deltaMB: number, db: DbClient = prisma) {
  if (deltaMB <= 0) return;
  await db.user.update({ where: { id: userId }, data: { creatorStorageUsedMB: { decrement: deltaMB } } });
}
