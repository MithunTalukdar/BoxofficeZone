// Category runtime rule ("Runtime Accept" in the organizer's category settings):
// a category can require a project runtime that is under N mins, over N mins,
// or between N and M mins. Shared by the submit modal (to disable categories a
// project doesn't fit) and /api/v1/submissions (the authoritative check).

export type RuntimeRule = {
  runtimeType?: string | null;
  runtimeValue?: string | null;
  runtimeMax?: string | null;
};

export type RuntimeCheck =
  | { ok: true }
  | { ok: false; reason: "missing" | "mismatch"; requirement: string };

/** Project runtime is free text in older data ("18", "18 min", "1h 30m"), so
 *  read it leniently. Returns null when no minutes can be read. */
export function parseRuntimeMinutes(raw: string | number | null | undefined): number | null {
  if (raw == null) return null;
  const s = String(raw).trim().toLowerCase();
  if (!s) return null;
  const hm = s.match(/^(\d+(?:\.\d+)?)\s*h(?:ours?|rs?)?\s*(?:(\d+(?:\.\d+)?)\s*m(?:in(?:ute)?s?)?)?$/);
  if (hm) return Number(hm[1]) * 60 + (hm[2] ? Number(hm[2]) : 0);
  const n = s.match(/^(\d+(?:\.\d+)?)\s*(?:m|mins?|minutes?)?$/);
  return n ? Number(n[1]) : null;
}

function num(v: string | null | undefined): number | null {
  if (v == null || !String(v).trim()) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Human wording of the rule, e.g. "under 40 mins". null when the category has
 *  no (complete) runtime rule. */
export function runtimeRequirementText(rule: RuntimeRule | null | undefined): string | null {
  if (!rule?.runtimeType) return null;
  const min = num(rule.runtimeValue);
  if (min == null) return null;
  if (rule.runtimeType === "under") return `under ${min} mins`;
  if (rule.runtimeType === "over") return `over ${min} mins`;
  if (rule.runtimeType === "between") {
    const max = num(rule.runtimeMax);
    return max == null ? null : `between ${min} and ${max} mins`;
  }
  return null;
}

export function checkRuntimeEligibility(
  rule: RuntimeRule | null | undefined,
  projectRuntime: string | number | null | undefined,
): RuntimeCheck {
  const requirement = runtimeRequirementText(rule);
  if (!rule || !requirement) return { ok: true }; // no rule configured
  const minutes = parseRuntimeMinutes(projectRuntime);
  if (minutes == null) return { ok: false, reason: "missing", requirement };
  const min = num(rule.runtimeValue)!;
  const max = num(rule.runtimeMax);
  const fits =
    rule.runtimeType === "under" ? minutes < min
    : rule.runtimeType === "over" ? minutes > min
    : max != null && minutes >= min && minutes <= max;
  return fits ? { ok: true } : { ok: false, reason: "mismatch", requirement };
}

/** One-line explanation for a creator whose project doesn't fit. */
export function runtimeIneligibleMessage(check: Extract<RuntimeCheck, { ok: false }>, projectRuntime?: string | number | null): string {
  if (check.reason === "missing") {
    return `This category needs a runtime ${check.requirement}. Add your project's runtime (in minutes) first.`;
  }
  const minutes = parseRuntimeMinutes(projectRuntime);
  return `This category only accepts projects with a runtime ${check.requirement}${minutes != null ? ` (yours is ${minutes} mins)` : ""}.`;
}
