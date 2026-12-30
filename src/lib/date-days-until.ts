// Whole-day countdown, normalized to local midnight on both sides. Diffing
// raw timestamps (which carry the current time-of-day) against a deadline
// stored as midnight produces a fractional day that different call sites
// were rounding inconsistently (Math.ceil vs Math.round) — e.g. "104 days
// remaining" in one place and "103 days" in another for the same deadline.
// Normalizing both operands to midnight first makes the result an exact
// integer that only changes at the actual day boundary, regardless of what
// time of day "now" happens to be.
export function daysBetween(from: Date, to: Date): number {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((startOfDay(to) - startOfDay(from)) / 86400000);
}
