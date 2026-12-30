import { canViewProjectListing } from "@/lib/server/project-file-access";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { sendFilePasswordRequestedEmail } from "@/lib/server/file-privacy-emails";

// An organizer who hits a password-gated project can ask the creator for the
// password — this just emails the creator; there's no automated approval or
// delivery, the creator replies with the password themselves.
// The dynamic segment is the project's slug (named `id` only because Next.js
// requires a consistent segment name across all routes under this parent
// path, and a sibling route already claims `[id]` for the real DB id).
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const { id: slug } = await params;
  const project = await prisma.project.findUnique({
    where: { slug },
    select: {
      title: true, creatorId: true, visibility: true, suspended: true,
      filePrivacy: true,
      creator: { select: { id: true, name: true, email: true, suspended: true, deletionScheduledAt: true } },
    },
  });
  if (!project || !canViewProjectListing(project, session?.user) || project.filePrivacy !== "password") {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
  }

  await sendFilePasswordRequestedEmail({
    creator: project.creator,
    organizerName: session!.user.name,
    organizerEmail: session!.user.email,
    projectTitle: project.title,
  });

  return NextResponse.json({ data: { success: true } });
}
