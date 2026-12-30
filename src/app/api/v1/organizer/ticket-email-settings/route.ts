import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerMailOwner, getOrganizerFestival } from "@/lib/organizer-auth";

export async function GET() {
  const { session, error } = await requireOrganizerMailOwner();
  if (error) return error;

  const festival = await getOrganizerFestival(session!.user.id);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Create a festival first." } }, { status: 404 });
  }

  return NextResponse.json({
    data: {
      reminder1Week: festival.ticketReminder1WeekEnabled,
      reminder1Day: festival.ticketReminder1DayEnabled,
      postEventThankYou: festival.ticketPostEventThankYouEnabled,
    },
  });
}

const patchSchema = z.object({
  reminder1Week: z.boolean().optional(),
  reminder1Day: z.boolean().optional(),
  postEventThankYou: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const { session, error } = await requireOrganizerMailOwner();
  if (error) return error;

  const festival = await getOrganizerFestival(session!.user.id);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Create a festival first." } }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const updated = await prisma.festival.update({
    where: { id: festival.id },
    data: {
      ...(b.reminder1Week !== undefined ? { ticketReminder1WeekEnabled: b.reminder1Week } : {}),
      ...(b.reminder1Day !== undefined ? { ticketReminder1DayEnabled: b.reminder1Day } : {}),
      ...(b.postEventThankYou !== undefined ? { ticketPostEventThankYouEnabled: b.postEventThankYou } : {}),
    },
  });

  return NextResponse.json({
    data: {
      reminder1Week: updated.ticketReminder1WeekEnabled,
      reminder1Day: updated.ticketReminder1DayEnabled,
      postEventThankYou: updated.ticketPostEventThankYouEnabled,
    },
  });
}
