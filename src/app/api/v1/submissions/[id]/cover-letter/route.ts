import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

const bodySchema = z.object({ coverLetter: z.string().trim().min(1).max(2000) });

// Lets a creator add a cover letter to a submission that skipped it at
// checkout (see POST /api/v1/submissions, which writes it into the shared
// `notes` column). One-shot only — once a submission has a cover letter it's
// locked (the organizer may already have read it while reviewing), so this
// 409s rather than overwriting an existing one. There is no separate edit
// endpoint by design.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { creatorId, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const { id } = await params;
  const submission = await prisma.submission.findUnique({ where: { id } });
  if (!submission || submission.creatorId !== creatorId!) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }
  if (submission.notes) {
    return NextResponse.json(
      { error: { code: "ALREADY_ADDED", message: "A cover letter has already been added to this submission." } },
      { status: 409 },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Enter a cover letter.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const updated = await prisma.submission.update({
    where: { id },
    data: { notes: parsed.data.coverLetter },
  });

  return NextResponse.json({ data: { id: updated.id, coverLetter: updated.notes } });
}
