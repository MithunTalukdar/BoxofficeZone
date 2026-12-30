import { submissionMediaAccess } from "@/lib/server/project-file-access";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { projectDownload } from "@/lib/server/project-download";

// Backs the "Download" button when the creator has set the project's
// download permission to "allow" — no per-organizer request/approval needed,
// unlike src/app/api/v1/organizer/download-requests/[id]/download/route.ts.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "manage");
  if (error) return error;

  const { id } = await params;
  const submission = await prisma.submission.findUnique({ where: { id }, include: { project: true } });
  if (!submission || submission.organizerId !== organizerId) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }
  if (submission.submissionStatus === "Withdrawn") {
    return NextResponse.json({ error: { code: "WITHDRAWN", message: "This submission was withdrawn and can no longer be acted on." } }, { status: 409 });
  }
  if (submission.creatorId !== submission.project.creatorId || submission.project.downloadPermission !== "allow" || submissionMediaAccess(submission.project, submission.submissionStatus) !== "granted") {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Download requires creator approval for this project." } },
      { status: 403 },
    );
  }

  return projectDownload(submission.project);
}
