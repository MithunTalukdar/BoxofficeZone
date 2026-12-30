import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { createNotification } from "@/lib/notifications";
import { sendDownloadRequestApprovedEmail } from "@/lib/server/download-request-emails";

const bodySchema = z.object({
  status: z.enum(["Approved", "Denied", "Revoked"]),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { creatorId, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const { id } = await params;
  const existing = await prisma.downloadRequest.findUnique({
    where: { id },
    include: {
      submission: { include: { project: true, festival: { select: { name: true } } } },
      organizer: { select: { id: true, name: true, email: true } },
      creator: { select: { name: true } },
    },
  });
  if (!existing || existing.creatorId !== creatorId || existing.submission.project.creatorId !== creatorId || existing.submission.organizerId !== existing.organizerId) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Download request not found." } }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const next = parsed.data.status;
  if (next === existing.status) return NextResponse.json({ data: { id, status: next } });
  const valid = next === "Revoked" ? existing.status === "Approved"
    : next === "Denied" ? existing.status === "Pending"
    : ["Pending", "Revoked", "Denied"].includes(existing.status);
  if (!valid) {
    return NextResponse.json({ error: { code: "INVALID_TRANSITION", message: "Refresh the request before changing access." } }, { status: 409 });
  }
  const updated = await prisma.downloadRequest.updateMany({
    where: {
      id, status: existing.status, creatorId: creatorId!,
      ...(next === "Approved" ? { submission: { submissionStatus: { not: "Withdrawn" }, project: { suspended: false } } } : {}),
    },
    data: {
      status: parsed.data.status,
      ...(parsed.data.status !== "Revoked" ? { respondedAt: new Date() } : {}),
      organizerSeenAt: null, // a fresh response the organizer hasn't looked at yet
    },
  });

  if (!updated.count) {
    return NextResponse.json({ error: { code: "CONFLICT", message: "This request has changed. Refresh and try again." } }, { status: 409 });
  }

  await createNotification(prisma, {
    userId: existing.organizerId,
    source: "System",
    title: "Download Request Updated",
    body: `Download access ${parsed.data.status.toLowerCase()} for '${existing.submission.project.title}'.`,
    audience: "organizer",
    category: "download_request",
  });

  if (parsed.data.status === "Approved") {
    await sendDownloadRequestApprovedEmail({
      organizer: existing.organizer,
      creatorName: existing.creator.name,
      festivalName: existing.submission.festival.name,
      projectTitle: existing.submission.project.title,
    }).catch((err) => console.error("[download-requests] approval email failed:", err));
  }

  return NextResponse.json({ data: { id, status: next } });
}
