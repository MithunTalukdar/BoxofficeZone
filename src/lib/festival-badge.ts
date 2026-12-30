// Shared badge auto-computation, used both when rendering festivals publicly
// (festival-mapper.ts) and for the admin panel's "auto" preview
// (AdminFestivalDetail.tsx). Kept dependency-free so it's safe to import from
// client components too.

export type FestivalBadge = "NEW" | "OPEN" | "SOON" | "CLOSED";

/**
 * Derives the badge from submission dates alone:
 *  - before openDate            -> SOON
 *  - between openDate and close -> OPEN
 *  - after submissionCloseDate  -> CLOSED
 *  - no dates set                -> falls back to NEW
 * "NEW" is otherwise only reachable via a manual override, since freshness
 * isn't something the submission window can tell us.
 */
export function computeAutoBadge(openDate: Date | string | null, submissionCloseDate: Date | string | null, now: Date = new Date()): FestivalBadge {
  const open = openDate ? new Date(openDate) : null;
  const close = submissionCloseDate ? new Date(submissionCloseDate) : null;

  if (open && now.getTime() < open.getTime()) return "SOON";
  if (close && now.getTime() > close.getTime()) return "CLOSED";
  if (open || close) return "OPEN";
  return "NEW";
}

export function submissionWindow(festival: {
  acceptSubmissions: boolean;
  openDate: Date | null;
  submissionCloseDate: Date | null;
  deadlines: { date: Date | null }[];
}, now = new Date()) {
  const dates = festival.deadlines.flatMap(({ date }) => date ? [date.getTime()] : []);
  const finalDate = dates.length ? new Date(Math.max(...dates)) : festival.submissionCloseDate;
  const state = !festival.acceptSubmissions || (finalDate && now > finalDate)
    ? "closed" : festival.openDate && now < festival.openDate ? "soon" : "open";
  return { state, finalDate } as const;
}
