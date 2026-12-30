import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getBunnyLibraryUsage, getBunnyVideoMeta } from "@/lib/bunny";
import { BUNNY_EMBED_MARKER, isBunnyUrl } from "@/lib/bunny-shared";

const MB = 1024 * 1024;
const GB = 1024 * MB;

// Backfill at most this many project video sizes per overview request — the
// Bunny API is one round-trip per video, so this converges the total over a
// few page loads instead of blocking on hundreds of calls at once.
const BACKFILL_LIMIT = 40;

async function backfillProjectSizes() {
  const stale = await prisma.project.findMany({
    where: {
      OR: [
        { trailerUrl: { contains: BUNNY_EMBED_MARKER }, trailerSizeMB: null },
        { mainProjectUrl: { contains: BUNNY_EMBED_MARKER }, mainFileSizeMB: null },
      ],
    },
    select: { id: true, trailerUrl: true, mainProjectUrl: true, trailerSizeMB: true, mainFileSizeMB: true },
    take: BACKFILL_LIMIT,
  });

  await Promise.all(
    stale.map(async (p) => {
      const data: { trailerSizeMB?: number; mainFileSizeMB?: number } = {};
      if (p.trailerSizeMB == null && isBunnyUrl(p.trailerUrl)) {
        const meta = await getBunnyVideoMeta(p.trailerUrl);
        if (meta.sizeBytes != null) data.trailerSizeMB = meta.sizeBytes / MB;
      }
      if (p.mainFileSizeMB == null && isBunnyUrl(p.mainProjectUrl)) {
        const meta = await getBunnyVideoMeta(p.mainProjectUrl);
        if (meta.sizeBytes != null) data.mainFileSizeMB = meta.sizeBytes / MB;
      }
      if (Object.keys(data).length > 0) {
        await prisma.project.update({ where: { id: p.id }, data }).catch(() => {});
      }
    }),
  );
}

export async function GET() {
  const { error } = await requireChannelPermission("video-storage", "view");
  if (error) return error;

  await backfillProjectSizes();

  const [bunny, setting, planAgg, festivalAgg, liveItemAgg, playlistCount, videoCount, suspendedPlaylists, projects, projectCount, suspendedProjects] =
    await Promise.all([
      getBunnyLibraryUsage(),
      prisma.platformSetting.findUnique({ where: { id: "singleton" }, select: { videoStorageCapGB: true } }),
      prisma.organizerStreamingPlan.aggregate({ _sum: { storageGB: true }, _count: true }),
      prisma.festival.aggregate({ _sum: { screeningStorageUsedMB: true } }),
      prisma.screeningPlaylistItem.aggregate({ _sum: { fileSizeMB: true } }),
      prisma.screeningPlaylist.count(),
      prisma.screeningPlaylistItem.count(),
      prisma.screeningPlaylist.count({ where: { status: "suspended" } }),
      prisma.project.findMany({
        where: { OR: [{ trailerUrl: { contains: BUNNY_EMBED_MARKER } }, { mainProjectUrl: { contains: BUNNY_EMBED_MARKER } }] },
        select: { trailerUrl: true, mainProjectUrl: true, trailerSizeMB: true, mainFileSizeMB: true },
      }),
      prisma.project.count(),
      prisma.project.count({ where: { suspended: true } }),
    ]);

  const projectUsedMB = projects.reduce(
    (sum, p) =>
      sum +
      (isBunnyUrl(p.trailerUrl) ? p.trailerSizeMB ?? 0 : 0) +
      (isBunnyUrl(p.mainProjectUrl) ? p.mainFileSizeMB ?? 0 : 0),
    0,
  );
  const projectsMissingSize = projects.filter(
    (p) => (isBunnyUrl(p.trailerUrl) && p.trailerSizeMB == null) || (isBunnyUrl(p.mainProjectUrl) && p.mainFileSizeMB == null),
  ).length;

  // Two different "used" figures for screenings:
  //  · quotaUsedMB  — cumulative billed upload volume (Festival.screeningStorageUsedMB),
  //    never decreases; this is what counts against an organizer's plan limit.
  //  · liveUsedMB   — what screening videos actually occupy on Bunny right now
  //    (sum of current ScreeningPlaylistItem.fileSizeMB); drops when videos are
  //    deleted after an event.
  //  · freedMB      — space reclaimed by those post-event deletions.
  const quotaUsedMB = Number(festivalAgg._sum.screeningStorageUsedMB ?? 0);
  const liveUsedMB = Number(liveItemAgg._sum.fileSizeMB ?? 0);
  const freedMB = Math.max(0, quotaUsedMB - liveUsedMB);
  const assignedGB = planAgg._sum.storageGB ?? 0;
  const assignedMB = assignedGB * 1024;

  // Capacity denominator: the admin-entered budget, else null (the UI shows a
  // note) — Bunny bills by usage, so it has no plan limit of its own.
  const capacityBytes = setting?.videoStorageCapGB != null ? setting.videoStorageCapGB * GB : null;

  return NextResponse.json({
    data: {
      bunny: {
        configured: bunny.configured,
        usedBytes: bunny.usedBytes,
        videoCount: bunny.videoCount,
        manualCapGB: setting?.videoStorageCapGB ?? null,
        capacityBytes,
      },
      screening: {
        assignedGB,
        assignedMB,
        quotaUsedMB,
        liveUsedMB,
        freedMB,
        remainingMB: Math.max(0, assignedMB - quotaUsedMB),
        planCount: planAgg._count,
        playlistCount,
        videoCount,
        suspendedPlaylists,
      },
      projects: {
        usedMB: projectUsedMB,
        projectCount,
        videoProjectCount: projects.length,
        suspendedProjects,
        projectsMissingSize,
      },
      // Actual bytes currently on Bunny, our tally (screening live + projects) —
      // used as the fallback when the library can't be read.
      liveTotalMB: liveUsedMB + projectUsedMB,
    },
  });
}
