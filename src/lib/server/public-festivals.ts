import { ACTIVE_ACCOUNT } from "@/lib/account-active";

// Visibilities that resolve when a festival's direct URL is opened. "unlisted"
// festivals aren't listed here or in any browse/search endpoint, but are still
// reachable by whoever has the link — that's the whole point of the tier.
export const FESTIVAL_DIRECT_LINK_VISIBILITY = ["public", "unlisted"] as const;

// A festival is live to the public only once approved and not suspended —
// visibility alone controls discoverability, not the actual gate.
export const FESTIVAL_PUBLIC_WHERE = { approvalStatus: "approved", suspended: false, organizer: ACTIVE_ACCOUNT } as const;

export const LISTED_FESTIVAL_WHERE = { ...FESTIVAL_PUBLIC_WHERE, visibility: "public" } as const;

// The Prisma OR clause every "resolve by direct link" lookup should use:
// "public" additionally needs admin approval to be reachable at all, but
// "unlisted" only needs to not be suspended — it's never listed anywhere,
// so the link itself is already the only access control it needs.
export function festivalDirectLinkOr() {
  return [
    { visibility: "public" as const, ...FESTIVAL_PUBLIC_WHERE },
    { visibility: "unlisted" as const, suspended: false, organizer: ACTIVE_ACCOUNT },
  ];
}

export const FESTIVAL_PUBLIC_INCLUDE = {
  categories: { orderBy: { sortOrder: "asc" as const }, include: { deadlinePrices: true } },
  deadlines: { orderBy: { sortOrder: "asc" as const } },
  venues: { orderBy: { sortOrder: "asc" as const } },
  organizers: { orderBy: { sortOrder: "asc" as const } },
  rules: { orderBy: { sortOrder: "asc" as const } },
  awards: { orderBy: { sortOrder: "asc" as const } },
  gallery: { orderBy: { sortOrder: "asc" as const } },
  sponsors: { orderBy: { sortOrder: "asc" as const } },
  news: { orderBy: { sortOrder: "asc" as const } },
  socialLinks: true,
  attachments: { orderBy: { sortOrder: "asc" as const } },
  accreditations: { orderBy: { sortOrder: "asc" as const } },
  // Draft results must never surface publicly — an organizer un-publishing
  // one only flipped `status` (see organizer/results/[id]/route.ts), so this
  // filter is the actual gate, not just the ordering below.
  results: { where: { status: "Published" }, orderBy: { publishedAt: "desc" as const }, take: 1 },
  reviews: {
    where: { hiddenByOrganizer: false, hiddenByAdmin: false, visibility: { not: "private" } },
    include: { creator: { select: { name: true, image: true } } },
    orderBy: { createdAt: "desc" as const },
  },
  // Only the "sponsor" subcategory drives the "SPONSORED" badge — presence
  // (permanent or currently within its window) is checked in the mapper.
  sponsorshipSlots: { where: { slot: "sponsor" }, select: { startAt: true, endAt: true } },
};
