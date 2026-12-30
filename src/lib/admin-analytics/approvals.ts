// Backs the Analytics & Reports "Refunds & Approvals" tab's approvals half
// — pending festival approvals, pending creator/organizer verification
// requests, and a turnaround-time performance report.
//
// Verification requests carry real submittedAt/reviewedAt timestamps, so
// their turnaround average is exact. Festival has no equivalent
// submitted/approved timestamp pair (only createdAt/updatedAt, and
// updatedAt changes on any edit, not just an approval decision) — rather
// than approximate a number that could be wrong, festival "performance" is
// reported as the age of the oldest still-pending item, which is always
// exact regardless of how many times the row's been touched.

import { prisma } from "@/lib/auth";
import type { AnalyticsQuery } from "./shared";

function avgTurnaroundHours(rows: { submittedAt: Date; reviewedAt: Date | null }[]): number | null {
  const resolved = rows.filter(r => r.reviewedAt);
  if (resolved.length === 0) return null;
  const totalMs = resolved.reduce((sum, r) => sum + (r.reviewedAt!.getTime() - r.submittedAt.getTime()), 0);
  return totalMs / resolved.length / (60 * 60 * 1000);
}

export async function getApprovalAnalytics(q: AnalyticsQuery) {
  const [
    pendingFestivals,
    oldestPendingFestival,
    resolvedCreatorRequests,
    pendingCreatorCount,
    resolvedOrganizerRequests,
    pendingOrganizerCount,
  ] = await Promise.all([
    prisma.festival.findMany({
      where: { approvalStatus: "pending" },
      select: { id: true, name: true, createdAt: true, organizer: { select: { name: true } } },
      orderBy: { createdAt: "asc" },
      take: 25,
    }),
    prisma.festival.findFirst({ where: { approvalStatus: "pending" }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
    prisma.creatorVerificationRequest.findMany({
      where: { reviewedAt: { gte: q.from, lte: q.to } },
      select: { submittedAt: true, reviewedAt: true },
    }),
    prisma.creatorVerificationRequest.count({ where: { status: "pending" } }),
    prisma.organizerVerificationRequest.findMany({
      where: { reviewedAt: { gte: q.from, lte: q.to } },
      select: { submittedAt: true, reviewedAt: true },
    }),
    prisma.organizerVerificationRequest.count({ where: { status: "pending" } }),
  ]);

  const now = Date.now();

  return {
    festivals: {
      pendingCount: pendingFestivals.length,
      oldestPendingDays: oldestPendingFestival ? Math.floor((now - oldestPendingFestival.createdAt.getTime()) / (24 * 60 * 60 * 1000)) : 0,
      queue: pendingFestivals.map(f => ({
        id: f.id,
        name: f.name,
        organizerName: f.organizer.name,
        pendingDays: Math.floor((now - f.createdAt.getTime()) / (24 * 60 * 60 * 1000)),
      })),
    },
    creatorVerifications: {
      pendingCount: pendingCreatorCount,
      avgTurnaroundHours: avgTurnaroundHours(resolvedCreatorRequests),
    },
    organizerVerifications: {
      pendingCount: pendingOrganizerCount,
      avgTurnaroundHours: avgTurnaroundHours(resolvedOrganizerRequests),
    },
  };
}

export type ApprovalAnalytics = Awaited<ReturnType<typeof getApprovalAnalytics>>;
