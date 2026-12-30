import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { createNotification } from "@/lib/notifications";

// "Cancel Request" on the organizer's Download Approvals page — withdraws a
// download request the creator hasn't approved yet. The row is deleted (not
// kept as a "Cancelled" status) so the organizer can request access again
// later from the submission.
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "manage");
  if (error) return error;

  const { id } = await params;
  const existing = await prisma.downloadRequest.findUnique({
    where: { id },
    include: { submission: { include: { project: { select: { title: true } }, festival: { select: { name: true } } } } },
  });
  if (!existing || existing.organizerId !== organizerId) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Download request not found." } }, { status: 404 });
  }
  if (existing.submission.submissionStatus === "Withdrawn") {
    return NextResponse.json({ error: { code: "WITHDRAWN", message: "This submission was withdrawn and can no longer be acted on." } }, { status: 409 });
  }
  if (existing.status === "Approved") {
    return NextResponse.json(
      { error: { code: "ALREADY_APPROVED", message: "This request has already been approved and can't be cancelled." } },
      { status: 409 },
    );
  }

  await prisma.downloadRequest.delete({ where: { id } });

  await createNotification(prisma, {
    userId: existing.creatorId,
    source: "Festival",
    title: "Download Request Withdrawn",
    body: `${existing.submission.festival.name} withdrew its download request for '${existing.submission.project.title}'.`,
    audience: "creator",
    category: "download_requests",
  });

  return NextResponse.json({ data: { id } });
}
