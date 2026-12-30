import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { auth, prisma } from "@/lib/auth";
import { reconcileProcessingItems } from "@/lib/screeningStatus";
import WatchPlaylistClient from "./WatchPlaylistClient";

async function getPlaylistScreening(slug: string, playlistId: string) {
  const festival = await prisma.festival.findFirst({ where: { slug }, select: { id: true, name: true, organizerId: true } });
  if (!festival) return null;

  const playlist = await prisma.screeningPlaylist.findFirst({
    where: { id: playlistId, festivalId: festival.id },
    include: {
      items: { orderBy: { sortOrder: "asc" } },
      schedules: { orderBy: { scheduledAt: "asc" } },
    },
  });
  if (!playlist) return null;

  // Admin kill-switch — a suspended playlist never plays, not even for the
  // organizer's own preview.
  if (playlist.status === "suspended") {
    return {
      festivalSlug: slug,
      playlistId,
      festivalName: festival.name,
      title: playlist.title,
      live: false,
      items: [] as { id: string; title: string }[],
      processing: false,
      nextScheduledAt: null,
      isOrganizerPreview: false,
      suspended: true,
    };
  }

  // The festival's own organizer can always preview their playlist directly
  // from their session — no booking reference, and no need to wait for the
  // scheduled window — but only for their own festival.
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const isOrganizerPreview = !!session?.user && session.user.id === festival.organizerId;

  const now = new Date();
  // A playlist can be assigned to several event windows — it's live once
  // any one of them has arrived.
  const live = playlist.schedules.some((s) => s.status === "Sent" || s.scheduledAt <= now);
  const nextScheduledAt = playlist.schedules.find((s) => s.status === "Scheduled" && s.scheduledAt > now)?.scheduledAt ?? null;

  // A video finishing its upload doesn't mean it's finished encoding on
  // Bunny — check any still-"processing" items against Bunny's live status
  // so a viewer arriving mid-transcode gets an honest "still processing"
  // message instead of a silently blank player.
  const reconciledItems = await reconcileProcessingItems(playlist.items);
  const items = reconciledItems
    .filter((v) => v.uploadStatus === "ready" && v.bunnyVideoId)
    // Titles only. This goes to every visitor; the player URLs come from
    // /api/v1/festivals/[slug]/watch-playlist/[playlistId] after a ticket check.
    .map((v) => ({ id: v.id, title: v.title }));
  const stillProcessing = reconciledItems.some((v) => v.uploadStatus === "processing");

  return {
    festivalSlug: slug,
    playlistId,
    festivalName: festival.name,
    title: playlist.title,
    live: (live || isOrganizerPreview) && items.length > 0,
    items,
    processing: (live || isOrganizerPreview) && items.length === 0 && stillProcessing,
    nextScheduledAt: nextScheduledAt ? nextScheduledAt.toISOString() : null,
    isOrganizerPreview,
    suspended: false,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; playlistId: string }>;
}): Promise<Metadata> {
  const { slug, playlistId } = await params;
  const screening = await getPlaylistScreening(slug, playlistId);
  if (!screening) return {};
  return {
    title: `${screening.title} — ${screening.festivalName} — BoxOfficeZone`,
  };
}
// Note: playlist/video titles are dynamic organizer content, not UI chrome, so
// the metadata title above is intentionally left untranslated.

export default async function WatchPlaylistPage({
  params,
}: {
  params: Promise<{ slug: string; playlistId: string }>;
}) {
  const { slug, playlistId } = await params;
  const screening = await getPlaylistScreening(slug, playlistId);
  if (!screening) notFound();
  return <WatchPlaylistClient screening={screening} />;
}
