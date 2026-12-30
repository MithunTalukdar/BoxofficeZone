import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Admins can see the institute ID card a student creator attached to a submission.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("submissions", "view");
  if (error) return error;
  const { id } = await params;

  const s = await prisma.submission.findUnique({
    where: { id },
    select: {
      isStudentSubmission: true, studentIdImage: true, studentIdFilename: true,
      studentIdStatus: true, studentIdReviewNote: true, studentIdReviewedAt: true, submittedAt: true,
    },
  });
  if (!s || !s.isStudentSubmission || !s.studentIdImage) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No student ID on this submission." } }, { status: 404 });
  }
  return NextResponse.json({
    data: {
      image: s.studentIdImage,
      filename: s.studentIdFilename,
      status: s.studentIdStatus,
      note: s.studentIdReviewNote,
      reviewedAt: s.studentIdReviewedAt,
      submittedAt: s.submittedAt,
    },
  });
}
