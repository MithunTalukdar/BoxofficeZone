import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { sendFestivalStatusEmail } from "@/lib/server/festival-status-emails";
import { SELECTION_STATUSES, SUBMISSION_STATUSES } from "@/lib/festival-email-defaults";

const bodySchema = z.object({
  category: z.enum(["selection", "submission"]),
  status: z.string().min(1),
  subject: z.string().trim().min(1).regex(/^[^\r\n]+$/),
  bodyHtml: z.string().trim().min(1),
});

// Manual "Send" for one status template (shown in the panel when autoSend is
// off) — dispatches right now to every submission currently sitting at that
// status for the configured festival, bypassing both the autoSend toggle and the
// on-date/immediate notify-mode gating used for the automatic path.
export async function POST(request: Request) {
  const { organizerId, error } = await requireOrganizerAccess("results", "manage");
  if (error) return error;
  if (!organizerId) return NextResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const { category, status, subject, bodyHtml } = parsed.data;
  const validStatuses: string[] = category === "selection" ? SELECTION_STATUSES : SUBMISSION_STATUSES;
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Unknown status for this category." } }, { status: 400 });
  }

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Create a festival first." } }, { status: 404 });

  const submissions = await prisma.submission.findMany({
    where: {
      organizerId,
      festivalId: festival.id,
      ...(category === "selection" ? { selectionStatus: status, submissionStatus: { notIn: ["Withdrawn", "Disqualified"] } } : { submissionStatus: status }),
    },
    select: { id: true, creatorId: true, festivalId: true, organizerId: true, categoryId: true },
  });

  if (submissions.length === 0) {
    return NextResponse.json({ error: { code: "NO_RECIPIENTS", message: "No submissions currently have this status." } }, { status: 400 });
  }

  let sent = 0;
  let failed = 0;
  for (const submission of submissions) {
    try {
      if (await sendFestivalStatusEmail({ submission, category, status, subject, bodyHtml })) sent++;
    } catch {
      failed++;
    }
  }

  return NextResponse.json({ data: { sent, failed, skipped: submissions.length - sent - failed, total: submissions.length } });
}
