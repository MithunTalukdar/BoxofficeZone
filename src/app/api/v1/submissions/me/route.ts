import { NextResponse } from "next/server";
import { lastDeadlineOf, isPastDeadline } from "@/lib/server/submission-deadline";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { formatMoney, getCurrencySymbol } from "@/lib/currency";
import { trackingLabel } from "@/lib/tracking-code";

function formatDate(d: Date | null) {
  if (!d) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const POSTER_COLORS = [
  "from-amber-500 to-orange-600",
  "from-blue-600 to-indigo-800",
  "from-teal-500 to-emerald-600",
  "from-purple-600 to-indigo-700",
  "from-rose-500 to-pink-700",
];

// A festival can have several deadlines (early bird, regular, final, etc). The
// chronologically last one is the true cutoff for the festival; whether we
// label it "Final Deadline" (still informational/forward-looking at the time
// the creator submitted) or "Last Deadline" (the creator submitted inside the
// window of that last cutoff, i.e. used their last chance) depends on where
// the submission date falls relative to the second-to-last deadline.
function computeDeadlineInfo(
  deadlines: { date: Date | null }[],
  submittedAt: Date | null,
): { label: string; date: string } | null {
  const sorted = deadlines
    .filter((d): d is { date: Date } => d.date !== null)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  if (sorted.length === 0) return null;
  const last = sorted[sorted.length - 1];
  const secondToLast = sorted.length > 1 ? sorted[sorted.length - 2] : null;
  const usedLastChance = !!submittedAt && !!secondToLast && submittedAt > secondToLast.date;
  return { label: usedLastChance ? "Last Deadline" : "Final Deadline", date: formatDate(last.date) };
}

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("submissions", "view");
  if (error) return error;

  const submissions = await prisma.submission.findMany({
    where: { creatorId: creatorId! },
    include: {
      project: true,
      festival: { include: { deadlines: true } },
      categoryFees: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: { submittedAt: "desc" },
  });

  // A withdrawal request (from either side, see docs/refund-system-plan.md)
  // doesn't touch submissionStatus until admin resolves it — surface it
  // separately so the creator sees something is in motion without any of
  // the existing status-driven UI changing underneath them.
  const pendingIds = submissions.filter((s) => s.submissionStatus !== "Withdrawn" && s.submissionStatus !== "Disqualified").map((s) => s.id);
  const pendingRequests = pendingIds.length
    ? await prisma.refundRequest.findMany({
        where: { entityType: "Submission", entityId: { in: pendingIds }, status: { in: ["pending_organizer", "pending_admin"] } },
        select: { entityId: true },
      })
    : [];
  const withdrawalPendingIds = new Set(pendingRequests.map((r) => r.entityId));

  const data = submissions.map((s, i) => {
    const deadlineInfo = computeDeadlineInfo(s.festival.deadlines, s.submittedAt);
    return {
      id: s.id,
      project: s.project.title,
      festival: s.festival.name,
      submitted: formatDate(s.submittedAt),
      status: s.submissionStatus !== "In Consideration" ? s.submissionStatus : s.selectionStatus,
      fee: formatMoney(Number(s.totalPaid), s.currency),
      currencySymbol: getCurrencySymbol(s.currency),
      category: s.categoryFees.map((c) => c.categoryName).join(", "),
      categoryFees: s.categoryFees.map((c) => ({ name: c.categoryName, amount: Number(c.amount), note: c.note ?? undefined })),
      totalPaid: Number(s.totalPaid),
      trackingNumber: trackingLabel(s),
      posterColor: POSTER_COLORS[i % POSTER_COLORS.length],
      // `address` is what the real organizer dashboard form actually writes
      // ("Street, City, Country") — `location` is only ever populated by
      // seed/demo data, so prefer address and fall back to it.
      location: s.festival.address || s.festival.location || "",
      festivalLogo: s.festival.logo ?? null,
      email: s.festival.email ?? "",
      website: s.festival.website ?? "",
      eventDate:
        s.festival.eventStartDate && s.festival.eventEndDate
          ? `${formatDate(s.festival.eventStartDate)} - ${formatDate(s.festival.eventEndDate)}`
          : "",
      notificationDate: formatDate(s.festival.notificationDate),
      deadlineLabel: deadlineInfo?.label ?? "",
      deadlineDate: deadlineInfo?.date ?? "",
      isArchived: s.isArchived,
      statusNote: s.statusNote ?? "",
      withdrawalPending: withdrawalPendingIds.has(s.id),
      // Past the festival's last deadline the creator can no longer withdraw.
      withdrawalClosed: isPastDeadline(lastDeadlineOf(s.festival, s.deadlineAt)),
      // Written at checkout (see POST /api/v1/submissions) into the same
      // generic `notes` column — surfaced back to the creator read-only so
      // they can see what they told the festival, and (when they skipped it)
      // add one after the fact via PATCH /api/v1/submissions/[id]/cover-letter.
      coverLetter: s.notes ?? null,
      // Snapshot of answers to the festival's own SubmissionForm (a separate
      // system from the cover letter above) — see
      // src/lib/submission-form-config.ts.
      submissionFormAnswers: s.submissionFormAnswers ?? null,
    };
  });

  return NextResponse.json({ data });
}
