// A submission's tracking ID is the festival's own sequence — a prefix plus a
// per-festival number — e.g. "NFF1000" (plus an optional suffix). Organizers set these in Festival
// Settings → Tracking Sequence; these are the fallbacks for the ones who
// never touched it, so nobody's submissions go out labelled "1", "2".

export const DEFAULT_TRACKING_START = 1000;

// Initials of the festival name: "Nashville Film Festival" → "NFF". Short or
// symbol-only names fall back to the first letters of the name itself, and a
// name with nothing alphanumeric at all to "SUB".
export function defaultTrackingPrefix(festivalName: string): string {
  const words = festivalName.replace(/[^A-Za-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  const initials = words.map((w) => w[0]).join("").toUpperCase().slice(0, 4);
  if (initials.length >= 2) return initials;
  const compact = festivalName.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 3);
  return compact || "SUB";
}

export function resolveTrackingPrefix(prefix: string | null | undefined, festivalName: string): string {
  return (prefix ?? "").trim() || defaultTrackingPrefix(festivalName);
}

// A stored start of 1 (the old column default) means "never configured" —
// starting a festival's tracking at 1 is the very thing these codes exist to
// avoid — so it resolves to the default alongside null. An organizer who
// deliberately types a number above 1 always gets exactly that.
export function resolveTrackingStart(start: number | null | undefined): number {
  return start != null && start > 1 ? start : DEFAULT_TRACKING_START;
}

// Optional text after the number ("-26" -> "NFF1000-26"). Letters, digits and
// . _ / - only, so it stays safe in codes, emails and file names.
export function resolveTrackingSuffix(suffix: string | null | undefined): string {
  return (suffix ?? "").replace(/[^A-Za-z0-9._/-]/g, "").slice(0, 12);
}

export function formatTrackingCode(prefix: string | null | undefined, festivalName: string, n: number, suffix?: string | null): string {
  return `${resolveTrackingPrefix(prefix, festivalName)}${n}${resolveTrackingSuffix(suffix)}`;
}

// What to print for a submission. Rows created before the sequence existed
// (and seed data) have no code, so they keep falling back to the internal
// row counter.
export function trackingLabel(sub: { trackingCode: string | null; trackingNumber: number }): string {
  return sub.trackingCode ?? `#${sub.trackingNumber}`;
}
