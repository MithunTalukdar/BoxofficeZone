import { prisma } from "@/lib/auth";
import { getBunnyVideoStatus } from "@/lib/bunny";

/**
 * A playlist item lands in the DB as "processing" the moment its upload
 * is issued — but the bytes still have to reach Bunny, which then needs time
 * to encode it before it's actually playable. This checks every
 * still-"processing" item against Bunny's live status and flips it to "ready" or "failed" in the
 * DB, so both the organizer panel and the public watch page reflect real
 * availability instead of assuming "uploaded" means "playable" (which is
 * what produced a blank, silently-broken player before).
 */
export type ItemEncodeInfo = { encodeStage?: string; encodeProgress?: number };

export async function reconcileProcessingItems<T extends { id: string; bunnyVideoId: string | null; uploadStatus: string }>(
  items: T[],
): Promise<(T & ItemEncodeInfo)[]> {
  const processing = items.filter((v) => v.uploadStatus === "processing" && v.bunnyVideoId);
  if (processing.length === 0) return items;

  const results = await Promise.all(
    processing.map(async (v) => {
      const { ready, failed, stage, progress } = await getBunnyVideoStatus(v.bunnyVideoId!);
      const nextStatus = failed ? "failed" : ready ? "ready" : "processing";
      return { id: v.id, nextStatus, stage, progress };
    }),
  );

  const changed = results.filter((r) => r.nextStatus !== "processing");
  if (changed.length > 0) {
    await Promise.all(
      changed.map((r) => prisma.screeningPlaylistItem.update({ where: { id: r.id }, data: { uploadStatus: r.nextStatus } })),
    );
  }

  const byId = new Map(results.map((r) => [r.id, r]));
  return items.map((v) => {
    const r = byId.get(v.id);
    return r ? { ...v, uploadStatus: r.nextStatus, encodeStage: r.stage, encodeProgress: r.progress } : v;
  });
}
