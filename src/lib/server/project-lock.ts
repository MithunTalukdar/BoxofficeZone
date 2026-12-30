import { prisma } from "@/lib/auth";

// Once a project has an active submission, its identity/content can't
// change out from under the judges/organizer who are reviewing (or already
// scored) it — see docs on Submission being a live join to Project, not a
// snapshot. These are exactly the fields projectScalarData() (see
// src/lib/project-mapper.ts) writes from that content; everything else
// (credits, specs, gallery, socials, attachments, etc.) stays freely
// editable.
export const LOCKED_PROJECT_FIELDS = ["title", "synopsis", "coverImage", "bannerImage", "trailerUrl", "mainProjectUrl"] as const;
export type LockedProjectField = (typeof LOCKED_PROJECT_FIELDS)[number];

export type ProjectLockStatus = {
  locked: boolean;
  // ISO date the lock lifts, once every active festival has an event end
  // date set — null while locked with at least one active festival that
  // hasn't set one yet (treated as still active, the safer default), or
  // when not locked at all.
  lockedUntil: string | null;
  festivalNames: string[];
};

const UNLOCKED: ProjectLockStatus = { locked: false, lockedUntil: null, festivalNames: [] };

type SubmissionForLock = { submissionStatus: string; festival: { name: string; eventEndDate: Date | null } };

// A project is locked while it has at least one submission that isn't
// Withdrawn/Disqualified, to a festival that either hasn't ended yet or
// hasn't set an event end date at all yet.
export function computeProjectLock(submissions: SubmissionForLock[]): ProjectLockStatus {
  const now = new Date();
  const active = submissions.filter(
    (s) => s.submissionStatus !== "Withdrawn" && s.submissionStatus !== "Disqualified" && (!s.festival.eventEndDate || s.festival.eventEndDate >= now),
  );
  if (active.length === 0) return UNLOCKED;

  const hasOpenEndedFestival = active.some((s) => !s.festival.eventEndDate);
  const datedEnds = active.map((s) => s.festival.eventEndDate).filter((d): d is Date => !!d);
  const lockedUntil = hasOpenEndedFestival ? null : new Date(Math.max(...datedEnds.map((d) => d.getTime()))).toISOString();

  return { locked: true, lockedUntil, festivalNames: Array.from(new Set(active.map((s) => s.festival.name))) };
}

export async function getProjectLockStatus(projectId: string): Promise<ProjectLockStatus> {
  const submissions = await prisma.submission.findMany({
    where: { projectId },
    select: { submissionStatus: true, festival: { select: { name: true, eventEndDate: true } } },
  });
  return computeProjectLock(submissions);
}

export function lockErrorMessage(lock: ProjectLockStatus): string {
  const where = lock.festivalNames.length > 0 ? ` (${lock.festivalNames.join(", ")})` : "";
  const until = lock.lockedUntil
    ? ` This unlocks once the festival ends on ${new Date(lock.lockedUntil).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}.`
    : " This unlocks once the festival's event dates are set and it has ended.";
  return `This project is submitted to a festival${where} that hasn't ended yet, so its title, synopsis, cover/banner images, and files can't be changed or deleted right now.${until}`;
}
