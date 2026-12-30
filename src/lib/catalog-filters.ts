import type { Festival } from "./data";

export const initialCriteria = {
  country: "", outside: false, date: "", after: false,
  deadline: "", later: false, years: 1, fee: 100, runtime: 120, completion: 0,
};
export type Criteria = typeof initialCriteria;
export type CriteriaProps = {
  criteria: Criteria;
  countries: string[];
  update: (patch: Partial<Criteria>) => void;
};

export function region(f: Festival) {
  return f.location.split(",").at(-1)?.trim() ?? "";
}

// The API formats date ranges as "May 14, 2026 - May 25, 2026".
// The bundled offline catalog also uses the compact "May 14-25, 2026".
function matchesDate(label: string, day: string, after: boolean) {
  if (!day) return true;
  const start = label.split(" - ")[0].replace(/(\d{1,2})[-–]\d{1,2},/, "$1,");
  const value = Date.parse(start);
  const target = Date.parse(day + "T00:00:00");
  return after ? value >= target : value <= target;
}

export function matchesCriteria(fest: Festival, c: Criteria) {
  if (c.country && (region(fest) === c.country) === c.outside) return false;
  if (!matchesDate(fest.eventDate, c.date, c.after) ||
      !matchesDate(fest.nextDeadline || fest.deadline, c.deadline, c.later)) return false;
  if (c.years > 1 && fest.yearsRunning < c.years) return false;
  if (c.fee === 100 && c.runtime === 120 && !c.completion) return true;
  return fest.categories?.some(category => {
    // The entry fee control is denominated in USD. Never compare raw amounts across currencies.
    if (c.fee < 100 && !category.deadlines?.some(({ fee }) =>
      /^free$/i.test(fee) || ((fest.currency ?? "USD") === "USD" &&
        /^\$?\d+(\.\d+)?$/.test(fee) && Number(fee.replace("$", "")) <= c.fee)
    )) return false;
    const rule = category.eligibility;
    if (c.completion && rule?.completionDate) {
      const cutoff = new Date();
      cutoff.setFullYear(cutoff.getFullYear() - c.completion);
      if (Date.parse(rule.completionDate) > cutoff.getTime()) return false;
    }
    if (c.runtime < 120 && rule?.runtimeValue) {
      const bound = Number(rule.runtimeValue);
      if (rule.runtimeType === "under" && c.runtime >= bound) return false;
      if (rule.runtimeType === "over" && c.runtime <= bound) return false;
      if (rule.runtimeType === "between" && (c.runtime < bound || c.runtime > Number(rule.runtimeMax))) return false;
    }
    return true;
  }) ?? false;
}
