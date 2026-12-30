import { NextResponse } from "next/server";
import { signBunnyEmbed } from "@/lib/bunny";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireChannelPermission("video-storage", "view");
  if (error) return error;

  const [plans, onlineFestivals, playlists] = await Promise.all([
    prisma.organizerStreamingPlan.findMany({
      include: { organizer: { select: { id: true, name: true, email: true } } },
    }),
    prisma.festival.findMany({
      where: { eventMode: "online" },
      select: {
        id: true,
        slug: true,
        name: true,
        screeningStorageUsedMB: true,
        organizerId: true,
        organizer: { select: { id: true, name: true, email: true } },
        _count: { select: { screeningPlaylists: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.screeningPlaylist.findMany({
      include: {
        items: { orderBy: { sortOrder: "asc" } },
        schedules: { select: { status: true, scheduledAt: true } },
        festival: {
          select: { id: true, slug: true, name: true, organizer: { select: { id: true, name: true, email: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // One online festival per organizer in practice (getOnlineFestival picks the
  // earliest) — key by organizerId, first wins.
  const festByOrganizer = new Map<string, (typeof onlineFestivals)[number]>();
  for (const f of onlineFestivals) {
    if (!festByOrganizer.has(f.organizerId)) festByOrganizer.set(f.organizerId, f);
  }

  // Per festival: how many videos are *currently* on Bunny, and how many MB
  // they actually occupy right now (`liveMB`). This is distinct from the
  // festival's `screeningStorageUsedMB`, which is the cumulative, billed
  // upload volume and never drops when videos are deleted after an event.
  const videoCountByFestival = new Map<string, number>();
  const liveMBByFestival = new Map<string, number>();
  for (const p of playlists) {
    videoCountByFestival.set(p.festival.id, (videoCountByFestival.get(p.festival.id) ?? 0) + p.items.length);
    const mb = p.items.reduce((s, v) => s + Number(v.fileSizeMB), 0);
    liveMBByFestival.set(p.festival.id, (liveMBByFestival.get(p.festival.id) ?? 0) + mb);
  }

  const organizerIds = new Set<string>([...plans.map((p) => p.organizerId), ...festByOrganizer.keys()]);

  const organizers = [...organizerIds].map((id) => {
    const plan = plans.find((p) => p.organizerId === id);
    const fest = festByOrganizer.get(id);
    const who = plan?.organizer ?? fest?.organizer ?? null;
    const quotaUsedMB = fest ? fest.screeningStorageUsedMB : 0;
    const liveUsedMB = fest ? liveMBByFestival.get(fest.id) ?? 0 : 0;
    const assignedMB = (plan?.storageGB ?? 0) * 1024;
    return {
      id,
      name: who?.name ?? "Unknown",
      email: who?.email ?? "",
      plan: plan
        ? {
            planId: plan.planId,
            storageGB: plan.storageGB,
            grantedByAdmin: plan.paidVia === "admin_grant",
            grantedByAdminName: plan.grantedByAdminName,
            adminNote: plan.adminNote,
            purchasedAt: plan.purchasedAt.toISOString(),
          }
        : null,
      // `quotaUsedMB` counts against the plan limit (billed lifetime volume);
      // `liveUsedMB` is what their videos take on Bunny right now;
      // `freedMB` is space reclaimed by post-event deletions.
      quotaUsedMB,
      liveUsedMB,
      freedMB: Math.max(0, quotaUsedMB - liveUsedMB),
      remainingMB: Math.max(0, assignedMB - quotaUsedMB),
      festival: fest ? { id: fest.id, slug: fest.slug, name: fest.name } : null,
      playlistCount: fest ? fest._count.screeningPlaylists : 0,
      videoCount: fest ? videoCountByFestival.get(fest.id) ?? 0 : 0,
    };
  });

  const playlistRows = playlists.map((p) => ({
    id: p.id,
    title: p.title,
    status: p.status,
    suspensionReason: p.suspensionReason,
    suspendedAt: p.suspendedAt ? p.suspendedAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
    festival: { id: p.festival.id, slug: p.festival.slug, name: p.festival.name },
    organizer: p.festival.organizer
      ? { id: p.festival.organizer.id, name: p.festival.organizer.name, email: p.festival.organizer.email }
      : null,
    scheduleStatuses: p.schedules.map((s) => s.status),
    items: p.items.map((v) => ({
      id: v.id,
      title: v.title,
      fileSizeMB: Number(v.fileSizeMB),
      uploadStatus: v.uploadStatus,
      watchUrl: v.bunnyVideoId ? signBunnyEmbed(v.bunnyVideoId) : null,
      bunnyVideoId: v.bunnyVideoId,
      createdAt: v.createdAt.toISOString(),
    })),
  }));

  return NextResponse.json({ data: { organizers, playlists: playlistRows } });
}
