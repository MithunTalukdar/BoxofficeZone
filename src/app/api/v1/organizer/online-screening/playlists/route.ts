import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { getOnlineFestival } from "@/lib/server/online-festival";
import { combineDateTime } from "../shared";

const bodySchema = z.object({
  title: z.string().min(1).max(200),
  eventDateIds: z.array(z.string().min(1)).min(1),
});

// Creates an empty playlist assigned to one or more online event window
// dates. Videos are uploaded into it afterwards via POST .../playlists/[id]/videos.
export async function POST(req: Request) {
  const { organizerId, error } = await requireOrganizerAccess("screening", "manage");
  if (error) return error;

  const festival = await getOnlineFestival(organizerId);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No online festival found." } }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  const eventDates = await prisma.festivalEventDate.findMany({
    where: { id: { in: b.eventDateIds }, festivalId: festival.id },
  });
  if (eventDates.length !== b.eventDateIds.length) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "One or more selected event window dates were not found." } }, { status: 404 });
  }
  const missingDate = eventDates.find((ed) => !ed.date);
  if (missingDate) {
    return NextResponse.json({ error: { code: "INVALID_DATE", message: "One of the selected event windows has no date set." } }, { status: 400 });
  }

  const now = new Date();
  const playlist = await prisma.screeningPlaylist.create({
    data: {
      festivalId: festival.id,
      title: b.title,
      schedules: {
        create: eventDates.map((ed) => {
          const scheduledAt = combineDateTime(ed.date!, ed.timingFrom);
          return {
            eventDateId: ed.id,
            scheduledAt,
            status: scheduledAt <= now ? "Sent" : "Scheduled",
            sentAt: scheduledAt <= now ? now : null,
          };
        }),
      },
    },
    include: {
      items: true,
      schedules: { include: { eventDate: true }, orderBy: { scheduledAt: "asc" } },
    },
  });

  return NextResponse.json({ data: playlist }, { status: 201 });
}
