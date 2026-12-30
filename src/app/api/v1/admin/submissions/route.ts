import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { trackingLabel } from "@/lib/tracking-code";

// Platform-wide submission tracker — every submission across every festival,
// with enough project/creator/festival context to filter and group by any
// of the three without a separate endpoint per view. Read-only: changing a
// submission's own status/judge/etc. stays the organizer's job in their own
// dashboard (POST /api/v1/organizer/submissions/[id]) — this is visibility
// only.
const MAX_ROWS = 500;

export async function GET(request: Request) {
  const { error } = await requireChannelPermission("submissions", "view");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const festivalId = searchParams.get("festivalId")?.trim() ?? "";
  const submissionStatus = searchParams.get("submissionStatus")?.trim() ?? "";
  const selectionStatus = searchParams.get("selectionStatus")?.trim() ?? "";

  const where = {
    ...(festivalId ? { festivalId } : {}),
    ...(submissionStatus ? { submissionStatus } : {}),
    ...(selectionStatus ? { selectionStatus } : {}),
    ...(q
      ? {
          OR: [
            { project: { title: { contains: q, mode: "insensitive" as const } } },
            { creator: { name: { contains: q, mode: "insensitive" as const } } },
            { creator: { email: { contains: q, mode: "insensitive" as const } } },
            { festival: { name: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [submissions, totalCount, statusCounts] = await Promise.all([
    prisma.submission.findMany({
      where,
      omit: { studentIdImage: true },
      include: {
        project: { select: { id: true, title: true, slug: true, coverImage: true, visibility: true, suspended: true } },
        creator: { select: { id: true, name: true, email: true } },
        festival: { select: { id: true, name: true, slug: true, organizer: { select: { name: true } } } },
        category: { select: { id: true, name: true } },
        judge: { select: { name: true } },
        categoryFees: { orderBy: { sortOrder: "asc" } },
        downloadRequest: { select: { status: true } },
      },
      orderBy: { submittedAt: "desc" },
      take: MAX_ROWS,
    }),
    prisma.submission.count({ where }),
    prisma.submission.groupBy({ by: ["submissionStatus", "selectionStatus"], where, _count: true }),
  ]);

  const totalPaidAgg = await prisma.submission.aggregate({ where, _sum: { totalPaid: true } });

  // Distinct festivals that have at least one submission — small enough to
  // hand the client whole for the "Festival" filter dropdown, independent
  // of whatever filter is currently narrowing the main list.
  const festivalOptions = await prisma.festival.findMany({
    where: { submissions: { some: {} } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  const data = submissions.map((s) => ({
    id: s.id,
    trackingNumber: trackingLabel(s),
    project: {
      id: s.project.id,
      title: s.project.title,
      slug: s.project.slug,
      coverImage: s.project.coverImage,
      visibility: s.project.visibility,
      suspended: s.project.suspended,
    },
    creator: { id: s.creator.id, name: s.creator.name, email: s.creator.email },
    festival: { id: s.festival.id, name: s.festival.name, slug: s.festival.slug, organizerName: s.festival.organizer.name },
    category: { id: s.category.id, name: s.category.name },
    submissionStatus: s.submissionStatus,
    selectionStatus: s.selectionStatus,
    statusNote: s.statusNote ?? "",
    isStudentSubmission: s.isStudentSubmission,
    studentIdStatus: s.studentIdStatus,
    judgeAssigned: s.judge?.name ?? "",
    categoryFees: s.categoryFees.map((f) => ({ category: f.categoryName, amount: Number(f.amount), note: f.note ?? undefined })),
    discountCode: s.discountCode,
    discountAmount: s.discountAmount ? Number(s.discountAmount) : 0,
    totalPaid: Number(s.totalPaid),
    currency: s.currency,
    address: s.address ?? "",
    city: s.city ?? "",
    country: s.country ?? "",
    phone: s.phone ?? "",
    isArchived: s.isArchived,
    downloadRequestStatus: s.downloadRequest?.status ?? null,
    coverLetter: s.notes ?? null,
    submissionFormAnswers: s.submissionFormAnswers ?? null,
    submittedAt: s.submittedAt,
    deadlineAt: s.deadlineAt,
    updatedAt: s.updatedAt,
  }));

  const bySubmissionStatus: Record<string, number> = {};
  const bySelectionStatus: Record<string, number> = {};
  for (const row of statusCounts) {
    bySubmissionStatus[row.submissionStatus] = (bySubmissionStatus[row.submissionStatus] ?? 0) + row._count;
    bySelectionStatus[row.selectionStatus] = (bySelectionStatus[row.selectionStatus] ?? 0) + row._count;
  }

  return NextResponse.json({
    data: {
      submissions: data,
      truncated: totalCount > MAX_ROWS,
      totals: {
        totalCount,
        totalPaid: Number(totalPaidAgg._sum.totalPaid ?? 0),
        bySubmissionStatus,
        bySelectionStatus,
      },
      festivalOptions,
    },
  });
}
