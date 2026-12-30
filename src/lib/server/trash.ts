import crypto from "node:crypto";
import { prisma } from "@/lib/auth";
import { kvDelete, kvGet, kvList, kvSet } from "@/lib/server/boz-store";

export const TRASH_RETENTION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export type TrashEntityType = "project" | "festival";

export type TrashRecord = {
  id: string;
  entityType: TrashEntityType;
  entityId: string;
  title: string;
  ownerUserId: string;
  deletedByUserId: string;
  reason: string;
  deletedAt: string;
  expiresAt: string;
  snapshot: Record<string, unknown>;
};

export async function moveToTrash(input: {
  entityType: TrashEntityType;
  entityId: string;
  title: string;
  ownerUserId: string;
  deletedByUserId: string;
  reason?: string;
  snapshot: Record<string, unknown>;
}): Promise<TrashRecord> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + TRASH_RETENTION_DAYS * DAY_MS);
  const id = crypto.randomUUID();
  const record: TrashRecord = {
    id,
    entityType: input.entityType,
    entityId: input.entityId,
    title: input.title,
    ownerUserId: input.ownerUserId,
    deletedByUserId: input.deletedByUserId,
    reason: input.reason ?? "",
    deletedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    snapshot: input.snapshot,
  };
  await kvSet("trash", id, record, TRASH_RETENTION_DAYS * DAY_MS);

  // Soft-hide the live record safely without destroying historical submissions/orders.
  if (input.entityType === "project") {
    await prisma.project.updateMany({
      where: { id: input.entityId },
      data: { visibility: "private", suspended: true },
    });
  } else {
    await prisma.festival.updateMany({
      where: { id: input.entityId },
      data: { visibility: "draft", suspended: true },
    });
  }
  return record;
}

export async function listTrashRecords(filter?: { ownerUserId?: string; entityType?: TrashEntityType }): Promise<TrashRecord[]> {
  const all = await kvList<TrashRecord>("trash", 500);
  return all
    .map((r) => r.value)
    .filter((r) => (!filter?.ownerUserId || r.ownerUserId === filter.ownerUserId))
    .filter((r) => (!filter?.entityType || r.entityType === filter.entityType))
    .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
}

export async function restoreFromTrash(id: string): Promise<TrashRecord | null> {
  const rec = await kvGet<TrashRecord>("trash", id);
  if (!rec) return null;

  if (rec.entityType === "project") {
    const prevVisibility = typeof rec.snapshot.visibility === "string" ? rec.snapshot.visibility : "private";
    await prisma.project.updateMany({
      where: { id: rec.entityId },
      data: { visibility: prevVisibility, suspended: false },
    });
  } else {
    const prevVisibility = typeof rec.snapshot.visibility === "string" ? rec.snapshot.visibility : "draft";
    await prisma.festival.updateMany({
      where: { id: rec.entityId },
      data: { visibility: prevVisibility, suspended: false },
    });
  }
  await kvDelete("trash", id);
  return rec;
}

export async function permanentlyDeleteFromTrash(id: string): Promise<boolean> {
  const rec = await kvGet<TrashRecord>("trash", id);
  if (!rec) return false;
  if (rec.entityType === "project") {
    await prisma.project.deleteMany({ where: { id: rec.entityId } });
  } else {
    await prisma.festival.deleteMany({ where: { id: rec.entityId } });
  }
  await kvDelete("trash", id);
  return true;
}

export async function runTrashPurgeSweep(): Promise<{ checked: number; purged: number }> {
  const rows = await prisma.verification.findMany({
    where: { identifier: "boz-kv:trash", expiresAt: { lte: new Date() } },
    take: 200,
  });
  let purged = 0;
  for (const row of rows) {
    try {
      const rec = JSON.parse(row.value) as TrashRecord;
      if (rec.entityType === "project") {
        await prisma.project.deleteMany({ where: { id: rec.entityId } });
      } else {
        await prisma.festival.deleteMany({ where: { id: rec.entityId } });
      }
      await prisma.verification.deleteMany({ where: { id: row.id } });
      purged++;
    } catch {
      // Leave intact for next sweep if a foreign-key order/submission blocks hard delete.
    }
  }
  return { checked: rows.length, purged };
}
