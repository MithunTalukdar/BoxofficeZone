import type { Prisma } from "@/generated/prisma/client";
import { lastDeadlineOf } from "@/lib/server/submission-deadline";
import { checkRuntimeEligibility, runtimeIneligibleMessage } from "@/lib/runtime-eligibility";

type Project = { country: string | null; city: string | null; runtime: string | null; completionYear: string | null };
type Rule = {
  projectOriginCountry: string | null;
  projectOriginCity: string | null;
  completionDate: string | null;
  runtimeType: string | null;
  runtimeValue: string | null;
  runtimeMax: string | null;
};

function normalized(value: string | null) {
  return value?.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase() ?? "";
}

export function projectEligibilityError(category: Rule, project: Project) {
  const runtime = checkRuntimeEligibility(category, project.runtime);
  if (!runtime.ok) {
    return { code: runtime.reason === "missing" ? "RUNTIME_MISSING" : "RUNTIME_INELIGIBLE", message: runtimeIneligibleMessage(runtime, project.runtime) };
  }
  for (const [location, required] of [[project.country, category.projectOriginCountry], [project.city, category.projectOriginCity]]) {
    if (normalized(required) && normalized(required) !== normalized(location)) {
      return { code: "ORIGIN_INELIGIBLE", message: "The project must originate in " + required?.trim() + "." };
    }
  }
  // Existing project records only identify a year. Never infer a month or day.
  const cutoff = category.completionDate?.match(/^(\d{4})(?:-|$)/)?.[1];
  if (cutoff) {
    const year = project.completionYear?.trim().match(/^(\d{4})(?:-|$)/)?.[1];
    if (!year || year < cutoff) {
      return { code: "COMPLETION_INELIGIBLE", message: "Check the project completion year. This category accepts projects completed on or after " + category.completionDate + "." };
    }
  }
  return null;
}

export async function submissionRound(
  db: Prisma.TransactionClient,
  category: { deadlineIds: string[]; festivalId: string },
  closeDate: Date | null,
  selectedId: string | undefined,
  waiver: { isDeadlineWaiver: boolean; extendDays: number | null } | null,
  now = Date.now(),
) {
  const rows = await db.festivalDeadline.findMany({
    where: { festivalId: category.festivalId, id: category.deadlineIds.length ? { in: category.deadlineIds } : undefined },
    select: { id: true, title: true, date: true },
  });
  const selected = rows.find((row) => row.id === selectedId && category.deadlineIds.includes(row.id));
  const deadline = selected?.date ?? lastDeadlineOf({ deadlines: rows, submissionCloseDate: closeDate });
  const extension = waiver?.isDeadlineWaiver && waiver.extendDays && waiver.extendDays > 0 ? waiver.extendDays * 86400000 : 0;
  const error = selectedId && !selected
    ? { code: "VALIDATION_ERROR", message: "That deadline does not belong to this category." }
    : deadline && deadline.getTime() + extension < now
      ? { code: "DEADLINE_PASSED", message: "The submission deadline for this category has passed." }
      : null;
  return { error, deadline, title: selected?.title ?? null };
}
