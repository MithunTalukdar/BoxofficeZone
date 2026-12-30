import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { projectDownload } from "@/lib/server/project-download";

// Backs the "Download" button on an Approved download request — resolves
// the creator's actual source file (not just the embeddable player
// link) and hands the organizer a real, time-limited download URL.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "manage");
  if (error) return error;

  const { id } = await params;
  const request = await prisma.downloadRequest.findUnique({
    where: { id },
    include: { submission: { include: { project: true } } },
  });
  if (!request || request.organizerId !== organizerId) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Download request not found." } }, { status: 404 });
  }
  if (request.submission.submissionStatus === "Withdrawn") {
    return NextResponse.json({ error: { code: "WITHDRAWN", message: "This submission was withdrawn and can no longer be acted on." } }, { status: 409 });
  }
  if (request.status !== "Approved" || request.submission.project.suspended || request.submission.organizerId !== request.organizerId || request.submission.project.creatorId !== request.creatorId) {
    return NextResponse.json(
      { error: { code: "NOT_APPROVED", message: "This creator hasn't approved a download yet." } },
      { status: 403 },
    );
  }

  return projectDownload(request.submission.project);
}
