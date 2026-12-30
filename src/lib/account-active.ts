// Prisma filter for "this account is not scheduled for deletion". While an account is in its 7-day
// recovery period everything it published (festivals, projects, its public profile) is hidden from
// the public; recovering the account makes it all visible again. Add it as `organizer:` / `creator:`
// to any query that shows another person's content publicly.
export const ACTIVE_ACCOUNT = { deletionScheduledAt: null, suspended: false } as const;
