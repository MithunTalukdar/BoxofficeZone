// Backs the Analytics & Reports "People" tab — Festival/Creator/Organizer
// totals by membership tier, active vs. deactivated, verified vs.
// unverified, and users active today. Mirrors the counting conventions
// already established in src/app/api/v1/admin/dashboard/route.ts (same
// User.role/hasOrganizerAccount/suspended fields, same tier-bucket shape)
// so the two surfaces never disagree on what "total creators" means.

import { prisma } from "@/lib/auth";

function tierBucket(rows: { _count: number }[], tiers: string[]) {
  const out = { free: 0, pro: 0, premium: 0 };
  rows.forEach((r, i) => {
    const tier = tiers[i];
    if (tier === "pro" || tier === "premium") out[tier] += r._count;
    else out.free += r._count;
  });
  return out;
}

export async function getPeopleAnalytics() {
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  const [
    totalFestivals,
    activeFestivals,
    suspendedFestivals,
    verifiedFestivals,
    festivalTierRows,
    totalCreators,
    suspendedCreators,
    verifiedCreators,
    creatorTierRows,
    totalOrganizers,
    suspendedOrganizers,
    verifiedOrganizers,
    organizerTierRows,
    activeSessionUsers,
  ] = await Promise.all([
    prisma.festival.count(),
    prisma.festival.count({ where: { approvalStatus: "approved", suspended: false } }),
    prisma.festival.count({ where: { suspended: true } }),
    prisma.festival.count({ where: { isVerified: true } }),
    prisma.festival.groupBy({ by: ["membership"], _count: true }),
    prisma.user.count({ where: { role: "creator" } }),
    prisma.user.count({ where: { role: "creator", suspended: true } }),
    prisma.user.count({ where: { role: "creator", creatorProfile: { isVerified: true } } }),
    prisma.user.groupBy({ by: ["creatorMembership"], where: { role: "creator" }, _count: true }),
    prisma.user.count({ where: { hasOrganizerAccount: true } }),
    prisma.user.count({ where: { hasOrganizerAccount: true, suspended: true } }),
    prisma.user.count({ where: { hasOrganizerAccount: true, organizerProfile: { isVerified: true } } }),
    prisma.user.groupBy({ by: ["organizerMembership"], where: { hasOrganizerAccount: true }, _count: true }),
    prisma.session.findMany({ where: { updatedAt: { gte: todayStart } }, select: { userId: true }, distinct: ["userId"] }),
  ]);

  const activeUserIds = activeSessionUsers.map(s => s.userId);
  const activeUsers = activeUserIds.length
    ? await prisma.user.findMany({ where: { id: { in: activeUserIds } }, select: { role: true, hasOrganizerAccount: true } })
    : [];

  return {
    festivals: {
      total: totalFestivals,
      active: activeFestivals,
      deactivated: suspendedFestivals,
      verified: verifiedFestivals,
      unverified: totalFestivals - verifiedFestivals,
      byTier: tierBucket(festivalTierRows, festivalTierRows.map(r => r.membership)),
    },
    creators: {
      total: totalCreators,
      active: totalCreators - suspendedCreators,
      deactivated: suspendedCreators,
      verified: verifiedCreators,
      unverified: totalCreators - verifiedCreators,
      byTier: tierBucket(creatorTierRows, creatorTierRows.map(r => r.creatorMembership)),
    },
    organizers: {
      total: totalOrganizers,
      active: totalOrganizers - suspendedOrganizers,
      deactivated: suspendedOrganizers,
      verified: verifiedOrganizers,
      unverified: totalOrganizers - verifiedOrganizers,
      byTier: tierBucket(organizerTierRows, organizerTierRows.map(r => r.organizerMembership)),
    },
    activeToday: {
      creators: activeUsers.filter(u => u.role === "creator").length,
      organizers: activeUsers.filter(u => u.hasOrganizerAccount).length,
    },
  };
}

export type PeopleAnalytics = Awaited<ReturnType<typeof getPeopleAnalytics>>;
