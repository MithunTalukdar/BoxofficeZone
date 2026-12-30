// The festival's last (final) submission deadline — the latest of its listed
// deadlines, falling back to the submission close date and then to the
// deadline recorded on the submission itself. Withdrawals (creator request and
// organizer "Withdraw Accept & Refund") are only allowed up to and including
// that day.
export function lastDeadlineOf(
  festival: { deadlines: { date: Date | null }[]; submissionCloseDate?: Date | null },
  submissionDeadlineAt?: Date | null,
): Date | null {
  const dates = festival.deadlines.map((d) => d.date).filter((d): d is Date => d !== null);
  if (dates.length > 0) return new Date(Math.max(...dates.map((d) => d.getTime())));
  return festival.submissionCloseDate ?? submissionDeadlineAt ?? null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

// True once the whole deadline day is over.
export function isPastDeadline(deadline: Date | null, now = Date.now()): boolean {
  return !!deadline && deadline.getTime() + DAY_MS <= now;
}
