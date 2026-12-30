import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { removeScreeningUpload } from "@/lib/server/screening-upload";
import { BunnyUploadError } from "@/lib/bunny";
import { deleteAnyVideo, issueVideoUpload } from "@/lib/server/video-assets";
import { getOnlineFestival } from "@/lib/server/online-festival";

async function getPlaylist(organizerId: string, playlistId: string) {
  const festival = await getOnlineFestival(organizerId);
  if (!festival) return { festival: null, playlist: null };
  const playlist = await prisma.screeningPlaylist.findFirst({ where: { id: playlistId, festivalId: festival.id } });
  return { festival, playlist };
}

const uploadSchema = z.object({
  title: z.string().min(1).max(200),
  sizeBytes: z.number().int().positive(),
});

// Appends a video to the end of the playlist's play sequence and returns a
// signed ticket — the browser then uploads the file direct to Bunny.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("screening", "manage");
  if (error) return error;

  const { id } = await params;
  const { festival, playlist } = await getPlaylist(organizerId, id);
  if (!festival || !playlist) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Playlist not found." } }, { status: 404 });
  }

  const parsed = uploadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;
  // Bunny's upload server enforces this exact length (see createBunnyUpload).
  const fileSizeMB = b.sizeBytes / (1024 * 1024);

  const streamingPlan = await prisma.organizerStreamingPlan.findUnique({ where: { organizerId } });
  if (!streamingPlan) {
    return NextResponse.json(
      { error: { code: "STREAMING_PLAN_REQUIRED", message: "Purchase a streaming plan before uploading." } },
      { status: 402 },
    );
  }
  if (festival.screeningStorageUsedMB + fileSizeMB > streamingPlan.storageGB * 1024) {
    return NextResponse.json(
      { error: { code: "STORAGE_LIMIT_EXCEEDED", message: "This upload would exceed your plan's storage limit." } },
      { status: 409 },
    );
  }

  let ticket;
  try {
    ticket = await issueVideoUpload({ title: b.title, ownerUserId: organizerId, purpose: "screening", sizeBytes: b.sizeBytes });
  } catch (err) {
    if (err instanceof BunnyUploadError) {
      return NextResponse.json({ error: { code: "VIDEO_NOT_CONFIGURED", message: err.message } }, { status: 503 });
    }
    throw err;
  }

  const created = await prisma.$transaction(async tx => {
    const charged = await tx.festival.updateMany({
      where: { id: festival.id, organizerId, screeningStorageUsedMB: { lte: streamingPlan.storageGB * 1024 - fileSizeMB } },
      data: { screeningStorageUsedMB: { increment: fileSizeMB } },
    });
    if (!charged.count) return null;
    const last = await tx.screeningPlaylistItem.findFirst({
      where: { playlistId: playlist.id }, orderBy: { sortOrder: "desc" }, select: { sortOrder: true },
    });
    return tx.screeningPlaylistItem.create({
      data: {
        playlistId: playlist.id, title: b.title, fileSizeMB, sortOrder: (last?.sortOrder ?? -1) + 1,
        bunnyVideoId: ticket.videoId, uploadStatus: "processing",
      },
    });
  }).catch(async error => {
    await deleteAnyVideo(ticket.videoId);
    throw error;
  });
  if (!created) {
    await deleteAnyVideo(ticket.videoId);
    return NextResponse.json(
      { error: { code: "STORAGE_LIMIT_EXCEEDED", message: "Storage limit reached." } }, { status: 409 },
    );
  }

  return NextResponse.json({ data: { item: created, ticket } }, { status: 201 });
}

const reorderSchema = z.object({
  itemIds: z.array(z.string().min(1)).min(1),
});

// Sets the playlist's play sequence to the given item id order.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("screening", "manage");
  if (error) return error;

  const { id } = await params;
  const { playlist } = await getPlaylist(organizerId, id);
  if (!playlist) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Playlist not found." } }, { status: 404 });
  }

  const parsed = reorderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const existingItems = await prisma.screeningPlaylistItem.findMany({ where: { playlistId: playlist.id }, select: { id: true } });
  const existingIds = new Set(existingItems.map((v) => v.id));
  const requestedIds = parsed.data.itemIds;
  if (requestedIds.length !== existingIds.size || new Set(requestedIds).size !== requestedIds.length || requestedIds.some((vid) => !existingIds.has(vid))) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "itemIds must match the playlist's current videos exactly." } }, { status: 400 });
  }

  await prisma.$transaction(
    requestedIds.map((itemId, index) =>
      prisma.screeningPlaylistItem.update({ where: { id: itemId }, data: { sortOrder: index } }),
    ),
  );

  const items = await prisma.screeningPlaylistItem.findMany({ where: { playlistId: playlist.id }, orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ data: items });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("screening", "manage");
  if (error) return error;

  const { id } = await params;
  const { festival, playlist } = await getPlaylist(organizerId, id);
  if (!festival || !playlist) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Playlist not found." } }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const itemId = searchParams.get("itemId");
  if (!itemId) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Missing itemId." } }, { status: 400 });
  }

  const item = await prisma.screeningPlaylistItem.findFirst({ where: { id: itemId, playlistId: playlist.id } });
  if (!item) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Video not found in this playlist." } }, { status: 404 });
  }
  if (item.bunnyVideoId && !await removeScreeningUpload(item.bunnyVideoId, organizerId, festival.id)) {
    return NextResponse.json({ error: { code: "REMOVE_FAILED", message: "Video removal unavailable." } }, { status: 409 });
  }

  await prisma.screeningPlaylistItem.delete({ where: { id: item.id } });

  // Close the sortOrder gap so remaining items stay contiguous.
  const remaining = await prisma.screeningPlaylistItem.findMany({ where: { playlistId: playlist.id }, orderBy: { sortOrder: "asc" } });
  await prisma.$transaction(
    remaining.map((v, index) => prisma.screeningPlaylistItem.update({ where: { id: v.id }, data: { sortOrder: index } })),
  );

  return NextResponse.json({ data: { ok: true } });
}
