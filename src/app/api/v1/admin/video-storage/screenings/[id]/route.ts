import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { deleteAnyVideo } from "@/lib/server/video-assets";
import { notifyUser } from "@/lib/server/admin-video-notify";

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("suspend"),
    reason: z.string().trim().max(500).optional(),
    // Sending the organizer a notice is optional — default to sending one.
    notify: z.boolean().optional(),
    message: z.string().trim().max(1000).optional(),
  }),
  z.object({ action: z.literal("unsuspend"), notify: z.boolean().optional() }),
  z.object({
    action: z.literal("notice"),
    title: z.string().trim().min(1).max(120),
    body: z.string().trim().min(1).max(1000),
  }),
]);

async function loadPlaylist(id: string) {
  return prisma.screeningPlaylist.findUnique({
    where: { id },
    include: {
      items: true,
      festival: { select: { id: true, slug: true, name: true, organizerId: true } },
    },
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("video-storage", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const playlist = await loadPlaylist(id);
  if (!playlist) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Playlist not found." } }, { status: 404 });
  }

  const admin = session!.user;
  const reqMeta = requestMeta(await headers());
  const link = `/festivals/${playlist.festival.slug}/watch/playlist/${playlist.id}`;
  const b = parsed.data;

  if (b.action === "notice") {
    await notifyUser({
      userId: playlist.festival.organizerId,
      audience: "organizer",
      adminId: admin.id,
      title: b.title,
      body: b.body,
      link,
    });
    await logActivity(prisma, {
      action: "admin.screening_notice",
      actor: { id: admin.id, role: "admin", name: admin.name, email: admin.email },
      entityType: "ScreeningPlaylist",
      entityId: playlist.id,
      summary: `${admin.name} sent a notice to the organizer of "${playlist.title}".`,
      request: reqMeta,
    });
    return NextResponse.json({ data: { ok: true } });
  }

  const suspend = b.action === "suspend";
  const reason = b.action === "suspend" ? b.reason?.trim() || null : null;
  const customMessage = b.action === "suspend" ? b.message?.trim() : undefined;
  const updated = await prisma.screeningPlaylist.update({
    where: { id: playlist.id },
    data: {
      status: suspend ? "suspended" : "active",
      suspendedAt: suspend ? new Date() : null,
      suspensionReason: reason,
    },
  });

  // A suspend can be silent (notify:false); an unsuspend always tells the
  // organizer their screening is playable again unless explicitly muted.
  if (b.notify !== false) {
    const title = suspend ? "Screening Suspended" : "Screening Restored";
    const body = suspend
      ? customMessage ||
        `Your screening playlist "${playlist.title}" has been suspended and is no longer playable to attendees.${reason ? ` Reason: ${reason}` : ""}`
      : `Your screening playlist "${playlist.title}" has been restored and is playable again.`;
    await notifyUser({ userId: playlist.festival.organizerId, audience: "organizer", adminId: admin.id, title, body, link });
  }

  await logActivity(prisma, {
    action: suspend ? "admin.screening_suspend" : "admin.screening_unsuspend",
    actor: { id: admin.id, role: "admin", name: admin.name, email: admin.email },
    entityType: "ScreeningPlaylist",
    entityId: playlist.id,
    summary: `${admin.name} ${suspend ? "suspended" : "unsuspended"} the screening playlist "${playlist.title}".`,
    metadata: reason ? { reason } : undefined,
    request: reqMeta,
  });

  return NextResponse.json({ data: { id: updated.id, status: updated.status } });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("video-storage", "delete");
  if (error) return error;

  const { id } = await params;
  const playlist = await loadPlaylist(id);
  if (!playlist) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Playlist not found." } }, { status: 404 });
  }

  const admin = session!.user;
  const reqMeta = requestMeta(await headers());
  const itemId = new URL(req.url).searchParams.get("itemId");

  // Single-video delete (mirrors the organizer route: remove the Bunny asset,
  // drop the row, then re-close the sortOrder gap).
  if (itemId) {
    const item = playlist.items.find((v) => v.id === itemId);
    if (!item) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Video not found in this playlist." } }, { status: 404 });
    }
    if (item.bunnyVideoId) await deleteAnyVideo(item.bunnyVideoId);
    await prisma.screeningPlaylistItem.delete({ where: { id: item.id } });
    const remaining = await prisma.screeningPlaylistItem.findMany({
      where: { playlistId: playlist.id },
      orderBy: { sortOrder: "asc" },
    });
    await prisma.$transaction(
      remaining.map((v, index) => prisma.screeningPlaylistItem.update({ where: { id: v.id }, data: { sortOrder: index } })),
    );

    await logActivity(prisma, {
      action: "admin.screening_video_delete",
      actor: { id: admin.id, role: "admin", name: admin.name, email: admin.email },
      entityType: "ScreeningPlaylistItem",
      entityId: item.id,
      summary: `${admin.name} deleted the screening video "${item.title}" from "${playlist.title}".`,
      request: reqMeta,
    });
    return NextResponse.json({ data: { ok: true } });
  }

  // Whole-playlist delete.
  await Promise.all(playlist.items.filter((v) => v.bunnyVideoId).map((v) => deleteAnyVideo(v.bunnyVideoId!)));
  // festival.screeningStorageUsedMB is deliberately left untouched — it's a
  // cumulative, never-decreasing total (same as the organizer delete route).
  await prisma.screeningPlaylist.delete({ where: { id: playlist.id } });

  await logActivity(prisma, {
    action: "admin.screening_delete",
    actor: { id: admin.id, role: "admin", name: admin.name, email: admin.email },
    entityType: "ScreeningPlaylist",
    entityId: playlist.id,
    summary: `${admin.name} deleted the screening playlist "${playlist.title}" (${playlist.items.length} videos).`,
    request: reqMeta,
  });
  return NextResponse.json({ data: { ok: true } });
}
