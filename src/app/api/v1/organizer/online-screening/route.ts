import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { isBunnyConfigured } from "@/lib/bunny";
import { reconcileProcessingItems } from "@/lib/screeningStatus";
import { getOnlineFestival } from "@/lib/server/online-festival";

export async function GET() {
  const { organizerId, permissions, error } = await requireOrganizerAccess("screening", "view");
  if (error) return error;

  const festival = await getOnlineFestival(organizerId);
  if (!festival) {
    return NextResponse.json({ data: { festival: null, eventDates: [], playlists: [], videoConfigured: isBunnyConfigured() } });
  }

  // Auto-send: any schedule whose window has arrived flips to "Sent".
  const canManage = permissions.screening === "manage";
  if (canManage) await prisma.screeningPlaylistSchedule.updateMany({
    where: { status: "Scheduled", scheduledAt: { lte: new Date() }, eventDate: { festivalId: festival.id } },
    data: { status: "Sent", sentAt: new Date() },
  });

  const [eventDates, playlists] = await Promise.all([
    prisma.festivalEventDate.findMany({
      where: { festivalId: festival.id },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.screeningPlaylist.findMany({
      where: { festivalId: festival.id },
      include: {
        items: { orderBy: { sortOrder: "asc" } },
        schedules: { include: { eventDate: true }, orderBy: { scheduledAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const reconciledPlaylists = !canManage ? playlists : await Promise.all(
    playlists.map(async (p) => ({ ...p, items: await reconcileProcessingItems(p.items) })),
  );

  return NextResponse.json({
    data: {
      festival: { id: festival.id, slug: festival.slug, name: festival.name, eventMode: festival.eventMode },
      eventDates,
      playlists: reconciledPlaylists,
      canManage,
      videoConfigured: isBunnyConfigured(),
      screeningStorageUsedMB: festival.screeningStorageUsedMB,
    },
  });
}
