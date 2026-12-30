// Shared between GET /api/v1/admin/festivals/[id] and PATCH
// /api/v1/admin/festivals — keeps the admin detail view's expected shape
// (FestivalDetail in AdminFestivalDetail.tsx) in exactly one place so the
// two routes can't drift apart.
export const FESTIVAL_DETAIL_INCLUDE = {
  organizer: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      image: true,
      createdAt: true,
      suspended: true,
      organizerMembership: true,
      organizerProfile: true,
    },
  },
  categories: { orderBy: { sortOrder: "asc" as const }, include: { deadlinePrices: true } },
  deadlines: { orderBy: { sortOrder: "asc" as const } },
  eventDates: { orderBy: { sortOrder: "asc" as const } },
  venues: { orderBy: { sortOrder: "asc" as const } },
  organizers: { orderBy: { sortOrder: "asc" as const } },
  rules: { orderBy: { sortOrder: "asc" as const } },
  awards: { orderBy: { sortOrder: "asc" as const } },
  attachments: { orderBy: { sortOrder: "asc" as const } },
  programs: { orderBy: { sortOrder: "asc" as const } },
  gallery: { orderBy: { sortOrder: "asc" as const } },
  sponsors: { orderBy: { sortOrder: "asc" as const } },
  news: { orderBy: { sortOrder: "asc" as const } },
  socialLinks: true,
  results: { orderBy: { createdAt: "desc" as const } },
  accreditations: { orderBy: { sortOrder: "asc" as const } },
  venueVerification: true,
  _count: {
    select: {
      submissions: true,
      ticketOrders: true,
      judges: true,
      reviews: true,
      donations: true,
      favoritedBy: true,
    },
  },
} as const;
