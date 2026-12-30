// Shared source of truth for Submission.selectionStatus / Submission.submissionStatus
// values, used by both the organizer's OrgSubmissionsPanel and the judge-facing
// selection-status / submission-status routes so the two surfaces never drift apart.

export const SELECTION_STATUSES = [
  "Under Review",
  "Selected",
  "Not Selected",
  "Award/Prize Winner",
  "Nominee",
  "Finalist",
  "Semi-Finalist",
  "Quarter-Finalist",
  "Group Stage",
  "Honourable Mention",
  // Neutral — no decision yet. Not an award and not a selection.
  "Undecided",
] as const;

// "Winner" is retired (merged into "Award/Prize Winner" — see
// scripts/migrate-winner-to-award-winner.ts) and can no longer be set; it
// stays here only so any not-yet-migrated row still reads as an award win.
export const WINNER_SELECTION_STATUSES = new Set(["Award/Prize Winner", "Winner"]);

export const SUBMISSION_STATUSES = ["In Consideration", "Disqualified", "Withdrawn"] as const;

export function isSelectionStatus(value: unknown): value is (typeof SELECTION_STATUSES)[number] {
  return typeof value === "string" && (SELECTION_STATUSES as readonly string[]).includes(value);
}

export function isSubmissionStatus(value: unknown): value is (typeof SUBMISSION_STATUSES)[number] {
  return typeof value === "string" && (SUBMISSION_STATUSES as readonly string[]).includes(value);
}
