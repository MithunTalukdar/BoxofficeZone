import { prisma } from "@/lib/auth";
import { getBunnyVideoState, removeBunnyVideo } from "@/lib/bunny";

// This is called only after the playlist has been scoped to its organizer.
// Only the transaction that removes the asset can credit an unfinished upload.
export async function removeScreeningUpload(id: string, organizerId: string, festivalId: string) {
  const where = { id, ownerUserId: organizerId, purpose: "screening" };
  const asset = await prisma.videoAsset.findFirst({ where, select: { sizeMB: true } });
  if (!asset) return false;
  const state = await getBunnyVideoState(id);
  if (state === "unknown" || !await removeBunnyVideo(id)) return false;
  await prisma.$transaction(async tx => {
    const removed = await tx.videoAsset.deleteMany({ where });
    if (removed.count && (state === "empty" || state === "failed")) {
      await tx.festival.updateMany({
        where: { id: festivalId, organizerId, screeningStorageUsedMB: { gte: asset.sizeMB } },
        data: { screeningStorageUsedMB: { decrement: asset.sizeMB } },
      });
    }
    await tx.screeningPlaylistItem.updateMany({
      where: { bunnyVideoId: id, playlist: { festivalId } },
      data: { bunnyVideoId: null, uploadStatus: "failed" },
    });
  });
  return true;
}
