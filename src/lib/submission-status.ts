export const QUALIFYING_SELECTION_STATUSES = [
  "Selected",
  "Finalist",
  "Semi-Finalist",
  "Quarter-Finalist",
  "Award/Prize Winner",
  "Winner",
  "Nominee",
  "Honourable Mention",
] as const;

export function normalizeSelectionStatusLabel(status: string): string {
  if (status === "Honourable Mention") return "Honorable Mention";
  return status;
}
