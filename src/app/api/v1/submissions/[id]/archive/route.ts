import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { creatorId, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const { id } = await params;
  const submission = await prisma.submission.findUnique({ where: { id } });
  if (!submission || submission.creatorId !== creatorId!) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }

  const updated = await prisma.submission.update({
    where: { id },
    data: { isArchived: !submission.isArchived },
  });

  return NextResponse.json({ data: { id: updated.id, isArchived: updated.isArchived } });
}
