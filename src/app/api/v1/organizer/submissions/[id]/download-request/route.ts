import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { createNotification } from "@/lib/notifications";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "manage");
  if (error) return error;

  const { id } = await params;
  const submission = await prisma.submission.findUnique({
    where: { id },
    include: { downloadRequest: true, project: true, festival: { select: { name: true } } },
  });
  if (!submission || submission.organizerId !== organizerId) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }
  if (submission.submissionStatus === "Withdrawn") {
    return NextResponse.json({ error: { code: "WITHDRAWN", message: "This submission was withdrawn and can no longer be acted on." } }, { status: 409 });
  }

  if (submission.downloadRequest) {
    return NextResponse.json({ data: { status: submission.downloadRequest.status } });
  }

  const created = await prisma.downloadRequest.create({
    data: {
      submissionId: submission.id,
      creatorId: submission.creatorId,
      organizerId: submission.organizerId,
    },
  });

  await createNotification(prisma, {
    userId: submission.creatorId,
    source: "Festival",
    title: "Download Access Requested",
    body: `${submission.festival.name} is requesting download access to '${submission.project.title}'.`,
    audience: "creator",
    category: "download_requests",
  });

  return NextResponse.json({ data: { status: created.status } }, { status: 201 });
}
