import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";

const bodySchema = z.object({ resultNotifyMode: z.enum(["on-date", "immediately"]) });

export async function PATCH(request: Request) {
  const { organizerId, error } = await requireOrganizerAccess("results", "manage");
  if (error) return error;
  if (!organizerId) return NextResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request body." } }, { status: 400 });
  }

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Create a festival first." } }, { status: 404 });
  }

  const updated = await prisma.festival.update({
    where: { id: festival.id },
    data: { resultNotifyMode: parsed.data.resultNotifyMode },
  });

  return NextResponse.json({ data: { resultNotifyMode: updated.resultNotifyMode } });
}
