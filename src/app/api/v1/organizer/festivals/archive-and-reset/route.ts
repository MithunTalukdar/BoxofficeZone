import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { requireOrganizer, getOrganizerFestival } from "@/lib/organizer-auth";
import { archiveAndResetFestival } from "@/lib/server/festival-reset";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { prisma } from "@/lib/auth";

const bodySchema = z.object({
  confirmed: z.literal(true),
  editionLabel: z.string().max(120).optional(),
});

export async function POST(req: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "You must confirm this action before it can proceed." } },
      { status: 400 },
    );
  }

  const festival = await getOrganizerFestival(session!.user.id);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No festival to archive yet." } }, { status: 404 });
  }

  // Archiving is never gated by the plan's per-year cap. Closing out a finished
  // edition creates nothing, so an organizer who has spent every slot must
  // still be able to archive; the cap is enforced when the *next* edition is
  // published (see the PUT in ../mine and src/lib/server/festival-limits.ts).
  let archive;
  try {
    archive = await archiveAndResetFestival({
      festivalId: festival.id,
      organizerId: session!.user.id,
      editionLabel: parsed.data.editionLabel,
    });
  } catch (err) {
    console.error("archive-and-reset failed:", err);
    return NextResponse.json(
      { error: { code: "ARCHIVE_FAILED", message: "Couldn't archive this festival. Please try again." } },
      { status: 500 },
    );
  }

  await logActivity(prisma, {
    action: "festival.archive_reset",
    actor: { id: session!.user.id, role: "organizer", name: session!.user.name, email: session!.user.email },
    entityType: "Festival",
    entityId: festival.id,
    summary: `${session!.user.name} archived "${festival.name}" (${archive.totalSubmissions} submissions, ${archive.totalTicketOrders} ticket orders) and started a new edition.`,
    metadata: { archiveId: archive.id },
    request: requestMeta(await headers()),
  });

  return NextResponse.json({ data: { archiveId: archive.id } });
}
