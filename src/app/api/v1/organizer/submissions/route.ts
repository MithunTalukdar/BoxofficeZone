import { submissionMediaAccess } from "@/lib/server/project-file-access";
import { NextResponse } from "next/server";
import { ownedVideoSigner } from "@/lib/server/video-assets";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { trackingLabel } from "@/lib/tracking-code";
import { lastDeadlineOf } from "@/lib/server/submission-deadline";

function formatDate(d: Date | null) {
  if (!d) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "view");
  if (error) return error;

  const submissions = await prisma.submission.findMany({
    where: { organizerId: organizerId! },
    // The institute ID image can be large — it is fetched on demand (submissions/[id]/student-id), never in the list.
    omit: { studentIdImage: true },
    include: {
      project: true,
      creator: true,
      judge: true,
      categoryFees: { orderBy: { sortOrder: "asc" } },
      downloadRequest: true,
      festival: { select: { currency: true, submissionCloseDate: true, deadlines: { select: { date: true } } } },
    },
    orderBy: { submittedAt: "desc" },
  });

  // A withdrawal request (from either side, see docs/refund-system-plan.md
  // §5.2) doesn't touch submissionStatus until admin resolves it.
  const pendingIds = submissions.filter((s) => s.submissionStatus !== "Withdrawn" && s.submissionStatus !== "Disqualified").map((s) => s.id);
  const pendingRequests = pendingIds.length
    ? await prisma.refundRequest.findMany({
        where: { entityType: "Submission", entityId: { in: pendingIds }, status: { in: ["pending_organizer", "pending_admin"] } },
        select: { entityId: true, status: true, requestedByRole: true, reason: true },
      })
    : [];
  const withdrawalByEntity = new Map(pendingRequests.map((r) => [r.entityId, r]));

  const sign = await ownedVideoSigner(submissions.map((s) => s.project.mainProjectUrl));

  const data = submissions.map((s) => ({
    id: s.id,
    project: s.project.title,
    image: s.project.coverImage ?? "",
    creator: s.creator.name,
    email: s.creator.email,
    phone: s.phone ?? "",
    address: s.address ?? "",
    city: s.city ?? "",
    country: s.country ?? "",
    runtime: s.project.runtime ?? "",
    categories: s.categoryFees.map((c) => ({
      category: c.categoryName,
      amount: Number(c.amount),
      note: c.note ?? undefined,
    })),
    discountCode: s.discountCode ?? undefined,
    discountAmount: s.discountAmount ? Number(s.discountAmount) : undefined,
    totalPaid: Number(s.totalPaid),
    lastDeadline: formatDate(s.deadlineAt),
    submitted: formatDate(s.submittedAt),
    submissionStatus: s.submissionStatus,
    selectionStatus: s.selectionStatus,
    isStudentSubmission: s.isStudentSubmission,
    studentIdStatus: s.studentIdStatus,
    trackingNumber: trackingLabel(s),
    statusNote: s.statusNote ?? "",
    judgeAssigned: s.judge?.name ?? "",
    judgeId: s.judgeId ?? "",
    isArchived: s.isArchived,
    prizeAmount: s.prizeAmount ? Number(s.prizeAmount) : null,
    prizeCurrency: s.prizeCurrency,
    festivalCurrency: s.festival.currency,
    prizeCreditedAt: s.prizeCreditedAt,
    downloadRequestStatus: s.downloadRequest?.status ?? null,
    downloadRequestId: s.downloadRequest?.id ?? null,
    downloadPermission: s.project.downloadPermission,
    // The actual screener is the creator's uploaded main project file on
    // Bunny (Submission.screenerUrl is a separate, currently-unpopulated
    // field) — this is what the "View" action embeds.
    // Password-protected projects never ship their URL in this list: the
    // organizer unlocks it via POST /submissions/[id]/screener first.
    screenerUrl: submissionMediaAccess(s.project, s.submissionStatus) !== "granted" ? "" : sign(s.project.mainProjectUrl, s.project.creatorId),
    hasScreener: !!s.project.mainProjectUrl && submissionMediaAccess(s.project, s.submissionStatus) !== "denied",
    screenerPasswordRequired: submissionMediaAccess(s.project, s.submissionStatus) === "password_required",
    withdrawalPending: withdrawalByEntity.has(s.id),
    // "pending_organizer" = a creator-requested withdrawal waiting for the
    // organizer's "Withdraw Accept & Refund"; "pending_admin" = already accepted.
    withdrawalStatus: withdrawalByEntity.get(s.id)?.status ?? null,
    withdrawalRequestedBy: withdrawalByEntity.get(s.id)?.requestedByRole ?? null,
    withdrawalReason: withdrawalByEntity.get(s.id)?.reason ?? null,
    // The festival's last deadline — the "Withdraw Accept & Refund" button hides after it.
    deadlineAt: lastDeadlineOf(s.festival, s.deadlineAt)?.toISOString() ?? null,
    // The creator's optional pitch note from checkout, stored on the shared
    // `notes` column — read-only here (only the creator can add/edit it).
    coverLetter: s.notes ?? null,
    // Answers to this festival's own SubmissionForm, if it has one — a
    // separate system from the cover letter above and from the judge-facing
    // JudgingForm (see src/lib/submission-form-config.ts).
    submissionFormAnswers: s.submissionFormAnswers ?? null,
  }));

  return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
}
