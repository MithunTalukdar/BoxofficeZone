import { verifyProjectPassword } from "@/lib/server/project-password";
import { submissionMediaAccess } from "@/lib/server/project-file-access";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { ownedVideoSigner } from "@/lib/server/video-assets";

// "View" on a download request for a password-protected project. Until the
// creator approves the request the real project password is required; once it
// is approved, the creator has granted access and no password is asked.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "view");
  if (error) return error;

  const { id } = await params;
  const dr = await prisma.downloadRequest.findUnique({
    where: { id },
    select: {
      organizerId: true,
      status: true,
      submission: {
        select: {
          organizerId: true, submissionStatus: true,
          project: { select: { id: true, suspended: true, filePrivacy: true, filePassword: true, mainProjectUrl: true, creatorId: true } },
        },
      },
    },
  });
  if (!dr || dr.organizerId !== organizerId || dr.submission.organizerId !== dr.organizerId) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Download request not found." } }, { status: 404 });
  }
  if (dr.submission.submissionStatus === "Withdrawn") {
    return NextResponse.json({ error: { code: "WITHDRAWN", message: "This submission was withdrawn and can no longer be acted on." } }, { status: 409 });
  }

  const { project } = dr.submission;
  const access = submissionMediaAccess(project, dr.submission.submissionStatus, dr.status);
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
