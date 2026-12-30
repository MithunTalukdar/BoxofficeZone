import { verifyProjectPassword } from "@/lib/server/project-password";
import { submissionMediaAccess } from "@/lib/server/project-file-access";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { ownedVideoSigner } from "@/lib/server/video-assets";

// Unlocks the screener for a password-protected project on the organizer's
// "View" action. The list endpoint withholds the URL for these projects; the
// real file password is checked here and the signed URL is returned only on a match.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "view");
  if (error) return error;

  const { id } = await params;
  const submission = await prisma.submission.findUnique({
    where: { id },
    select: {
      organizerId: true, submissionStatus: true,
      project: { select: { id: true, suspended: true, filePrivacy: true, filePassword: true, mainProjectUrl: true, creatorId: true } },
    },
  });
  if (!submission || submission.organizerId !== organizerId) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }

  const { project } = submission;
  const access = submissionMediaAccess(project, submission.submissionStatus);
  if (access === "denied") {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Screener unavailable." } }, { status: 403 });
  }
  if (access === "password_required") {
    const body = (await request.json().catch(() => null)) as { password?: string } | null;
    const password = typeof body?.password === "string" ? body.password.trim() : "";
    if (!password) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Password is required." } }, { status: 400 });
    }
    if (!(await verifyProjectPassword(prisma, project, password))) {
      return NextResponse.json({ error: { code: "INVALID_PASSWORD", message: "Incorrect password." } }, { status: 403 });
    }
  }

  const sign = await ownedVideoSigner([project.mainProjectUrl]);
  return NextResponse.json({ data: { screenerUrl: sign(project.mainProjectUrl, project.creatorId) } }, { headers: { "Cache-Control": "private, no-store" } });
}
