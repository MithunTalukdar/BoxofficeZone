import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { removeScreeningUpload } from "@/lib/server/screening-upload";
import { getOnlineFestival } from "@/lib/server/online-festival";
import { combineDateTime } from "../../shared";

const patchSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  eventDateIds: z.array(z.string().min(1)).min(1).optional(),
});

// Renames a playlist and/or replaces the set of event window dates it's
// assigned to.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("screening", "manage");
  if (error) return error;

  const { id } = await params;
  const festival = await getOnlineFestival(organizerId);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No online festival found." } }, { status: 404 });
  }

  const playlist = await prisma.screeningPlaylist.findFirst({ where: { id, festivalId: festival.id } });
  if (!playlist) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Playlist not found." } }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  if (b.eventDateIds) {
    const eventDates = await prisma.festivalEventDate.findMany({ where: { id: { in: b.eventDateIds }, festivalId: festival.id } });
    if (eventDates.length !== b.eventDateIds.length) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "One or more selected event window dates were not found." } }, { status: 404 });
    }
    const missingDate = eventDates.find((ed) => !ed.date);
    if (missingDate) {
      return NextResponse.json({ error: { code: "INVALID_DATE", message: "One of the selected event windows has no date set." } }, { status: 400 });
    }

    const now = new Date();
    await prisma.$transaction([
      prisma.screeningPlaylistSchedule.deleteMany({ where: { playlistId: playlist.id } }),
      prisma.screeningPlaylistSchedule.createMany({
        data: eventDates.map((ed) => {
          const scheduledAt = combineDateTime(ed.date!, ed.timingFrom);
          return {
            playlistId: playlist.id,
            eventDateId: ed.id,
            scheduledAt,
            status: scheduledAt <= now ? "Sent" : "Scheduled",
            sentAt: scheduledAt <= now ? now : null,
          };
        }),
      }),
    ]);
  }

  if (b.title) {
    await prisma.screeningPlaylist.update({ where: { id: playlist.id }, data: { title: b.title } });
  }

  const updated = await prisma.screeningPlaylist.findUnique({
    where: { id: playlist.id },
    include: { items: { orderBy: { sortOrder: "asc" } }, schedules: { include: { eventDate: true }, orderBy: { scheduledAt: "asc" } } },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("screening", "manage");
  if (error) return error;

  const { id } = await params;
  const festival = await getOnlineFestival(organizerId);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No online festival found." } }, { status: 404 });
  }

  const playlist = await prisma.screeningPlaylist.findFirst({ where: { id, festivalId: festival.id }, include: { items: true } });
  if (!playlist) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Playlist not found." } }, { status: 404 });
  }

  for (const item of playlist.items) {
    if (item.bunnyVideoId && !await removeScreeningUpload(item.bunnyVideoId, organizerId, festival.id)) {
      return NextResponse.json({ error: { code: "REMOVE_FAILED", message: "Check playlist items and retry removal." } }, { status: 409 });
    }
  }
  await prisma.screeningPlaylist.delete({ where: { id: playlist.id } });
  return NextResponse.json({ data: { ok: true } });
}
