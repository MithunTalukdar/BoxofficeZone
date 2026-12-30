import { removeProjectImage } from "./project-storage";
import { prisma } from "@/lib/auth";
import { getBunnyVideoState, isBunnyConfigured, removeBunnyVideo } from "@/lib/bunny";

// An upload ticket is good for 12 hours (see UPLOAD_TICKET_TTL_SEC), so a
// video that still has no bytes an hour after that never will.
const HOUR = 60 * 60 * 1000;
const ABANDONED_AFTER_MS = 13 * HOUR;
// Only look back a few days: anything older was already judged by an earlier
// sweep, and this keeps each run to a handful of Bunny lookups.
const LOOKBACK_MS = 3 * 24 * HOUR;
// A no-login upload is claimed within minutes of the form being submitted.
const UNCLAIMED_QUICK_AFTER_MS = 24 * HOUR;
const STALE_PENDING_RESERVATION_MS = 15 * 60 * 1000;
const BATCH = 200;

/**
 * Cleans up uploads that were issued but never delivered a usable video, and
 * gives back the storage quota they were charged for. Anything Bunny can't
 * answer for (an outage, a timeout) is left for the next run.
 */
export async function runVideoCleanupSweep() {
  const result = { checked: 0, removed: 0, refundedMB: 0, skipped: 0 };
  const now = Date.now();
  // Release any project-pending quota reservation orphaned by a process crash
  // mid-upload before contacting Bunny (each row is deleted + refunded once).
  const stalePending = await prisma.videoAsset.findMany({
    where: { purpose: "project-pending", ownerUserId: { not: null }, createdAt: { lt: new Date(now - STALE_PENDING_RESERVATION_MS) } },
    select: { id: true, ownerUserId: true, sizeMB: true }, take: BATCH,
  });
  for (const pending of stalePending) {
    result.checked++;
    const refunded = await prisma.$transaction(async (tx) => {
      const removed = await tx.videoAsset.deleteMany({
        where: { id: pending.id, purpose: "project-pending", ownerUserId: pending.ownerUserId },
      });
      if (!removed.count) return false;
      await tx.user.update({
        where: { id: pending.ownerUserId! },
        data: { creatorStorageUsedMB: { decrement: pending.sizeMB } },
      });
      return true;
    });
    if (refunded) {
      result.refundedMB += pending.sizeMB;
      result.removed++;
    }
  }
  const staleImages = await prisma.videoAsset.findMany({
    where: { purpose: "quick-image", ownerUserId: null, createdAt: { lt: new Date(now - UNCLAIMED_QUICK_AFTER_MS) } },
    select: { id: true }, take: BATCH,
  });
  for (const { id } of staleImages) {
    const lock = await prisma.videoAsset.updateMany({
      where: { id, purpose: "quick-image", ownerUserId: null }, data: { purpose: "image-removing" },
    });
    if (!lock.count) continue;
    result.checked++;
    try {
      await removeProjectImage(id);
      await prisma.videoAsset.deleteMany({ where: { id, purpose: "image-removing" } });
      result.removed++;
    } catch {
      await prisma.videoAsset.updateMany({ where: { id, purpose: "image-removing" }, data: { purpose: "quick-image" } });
      result.skipped++;
    }
  }
  if (!isBunnyConfigured()) return result;
  const libraryId = process.env.BUNNY_STREAM_LIBRARY_ID ?? "";

  // 1. No-login uploads nobody attached to a project.
  const unclaimed = await prisma.videoAsset.findMany({
    where: { purpose: "quick", ownerUserId: null, createdAt: { lt: new Date(now - UNCLAIMED_QUICK_AFTER_MS) } },
    take: BATCH,
  });
  for (const asset of unclaimed) {
    result.checked++;
    if (await removeBunnyVideo(asset.id)) {
      await prisma.videoAsset.delete({ where: { id: asset.id } }).catch(() => {});
      result.removed++;
    } else {
      result.skipped++;
    }
  }

  // 2. Owned uploads whose file never arrived, or that Bunny failed to process.
  const owned = await prisma.videoAsset.findMany({
    where: {
      ownerUserId: { not: null },
      purpose: { in: ["project", "screening"] },
      createdAt: { lt: new Date(now - ABANDONED_AFTER_MS), gt: new Date(now - LOOKBACK_MS) },
    },
    orderBy: { createdAt: "asc" },
    take: BATCH,
  });
  for (const asset of owned) {
    result.checked++;
    const state = await getBunnyVideoState(asset.id);
    if (state === "ok" || state === "unknown") continue;

    try {
      if (state === "missing") {
        // Already gone from Bunny by some other route — only the row is left.
        await prisma.videoAsset.delete({ where: { id: asset.id } });
        result.removed++;
        continue;
      }

      // Refund and drop the row in one transaction, so a crash can't leave a
      // refund without its row (a second refund) or a row without its refund.
      const link = `https://player.mediadelivery.net/embed/${libraryId}/${asset.id}`;
      if (asset.purpose === "project") {
        await prisma.$transaction([
          prisma.user.update({ where: { id: asset.ownerUserId! }, data: { creatorStorageUsedMB: { decrement: asset.sizeMB } } }),
          prisma.project.updateMany({ where: { creatorId: asset.ownerUserId!, trailerUrl: link }, data: { trailerUrl: null, trailerSizeMB: null } }),
          prisma.project.updateMany({ where: { creatorId: asset.ownerUserId!, mainProjectUrl: link }, data: { mainProjectUrl: null, mainFileSizeMB: null } }),
          prisma.videoAsset.delete({ where: { id: asset.id } }),
        ]);
      } else {
        const item = await prisma.screeningPlaylistItem.findFirst({
          where: { bunnyVideoId: asset.id },
          include: { playlist: { select: { festivalId: true } } },
        });
        await prisma.$transaction([
          ...(item
            ? [
                prisma.screeningPlaylistItem.update({
                  where: { id: item.id },
                  data: { uploadStatus: "failed", uploadError: "The upload didn't complete. Please add the video again.", bunnyVideoId: null },
                }),
                prisma.festival.update({
                  where: { id: item.playlist.festivalId },
                  data: { screeningStorageUsedMB: { decrement: Number(item.fileSizeMB) } },
                }),
              ]
            : []),
          prisma.videoAsset.delete({ where: { id: asset.id } }),
        ]);
      }
      result.refundedMB += asset.sizeMB;
      result.removed++;

      // Best effort: an empty or failed video holds next to nothing, and the
      // next sweep can't see it any more (its row is gone), so a miss here is
      // harmless and worth a log line.
      if (!(await removeBunnyVideo(asset.id))) console.error(`[video-cleanup] could not remove ${asset.id} from Bunny`);
    } catch (err) {
      result.skipped++;
      console.error(`[video-cleanup] ${asset.id}:`, err);
    }
  }

  return result;
}
