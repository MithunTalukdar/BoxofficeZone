import { applyTicketAvailability } from "@/lib/server/card-availability";
import { NextResponse } from "next/server";
import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import { prisma } from "@/lib/auth";
import { requireCreatorProAccess } from "@/lib/creator-auth";

function formatEventRange(start: Date | null, end: Date | null): string {
  if (!start) return "TBA";
  const monthDay = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  if (!end || end.getTime() === start.getTime()) {
    return `${monthDay(start)}, ${start.getFullYear()}`;
  }
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return `${start.toLocaleDateString("en-US", { month: "short" })} ${start.getDate()}-${end.getDate()}, ${start.getFullYear()}`;
  }
  return `${monthDay(start)} - ${monthDay(end)}, ${end.getFullYear()}`;
}

function formatDeadline(d: Date | null): string {
  if (!d) return "Rolling";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export async function GET() {
  const { creatorId, error } = await requireCreatorProAccess("submissions", "view");
  if (error) return error;
  const userId = creatorId!;

  const [projects, submissions] = await Promise.all([
    prisma.project.findMany({
      where: { creatorId: userId },
      select: { genres: true, categories: true, projectType: true, country: true },
    }),
    prisma.submission.findMany({ where: { creatorId: userId }, select: { festivalId: true } }),
  ]);

  // What this creator actually makes — used to score relevance below, not to
  // filter candidates out; a creator with no projects yet still gets a
  // sensible (lower-confidence) list instead of an empty one.
  const creatorGenres = new Set([...projects.flatMap((p) => p.genres), ...projects.flatMap((p) => p.categories)]);
  const creatorProjectTypes = new Set(projects.map((p) => p.projectType).filter((v): v is string => !!v));
  const creatorCountries = new Set(projects.map((p) => p.country).filter((v): v is string => !!v));
  const submittedFestivalIds = new Set(submissions.map((s) => s.festivalId));

  const now = new Date();

  const festivals = await prisma.festival.findMany({
    where: {
      visibility: "public",
      approvalStatus: "approved",
      acceptSubmissions: true,
      suspended: false,
      organizer: ACTIVE_ACCOUNT,
      // Festival Recommendations is a Pro/Premium organizer perk — a Standard
      // (free) organizer's festival is never surfaced here.
      membership: { in: ["pro", "premium"] },
      id: submittedFestivalIds.size ? { notIn: [...submittedFestivalIds] } : undefined,
    },
    include: {
      categories: true,
      deadlines: { orderBy: { date: "asc" } },
    },
    take: 100,
  });

  const scored = festivals.map((f) => {
    // Nearest deadline still in the future — falls back to the top-level
    // submission close date, then "Rolling" if neither is set.
    const upcomingDeadline = f.deadlines.find((d) => d.date && d.date >= now)?.date ?? f.submissionCloseDate ?? null;

    let score = 0;
    const maxScore = 100;

    // Genre/tag overlap (creator's project genres vs. this festival's tags) — 40pts
    if (creatorGenres.size > 0) {
      const overlap = f.tags.filter((t) => creatorGenres.has(t)).length;
      score += Math.min(40, overlap * 15);
    } else {
      score += 15; // no history yet — neutral partial credit
    }

    // Project-type overlap (creator's project types vs. any category's accepted types) — 35pts
    const categoryProjectTypes = new Set(f.categories.flatMap((c) => c.projectTypes));
    if (creatorProjectTypes.size > 0) {
      const overlap = [...creatorProjectTypes].filter((t) => categoryProjectTypes.has(t)).length;
      score += Math.min(35, overlap * 20);
    } else {
      score += 12;
    }

    // Country eligibility — open categories (no origin restriction) or a
    // direct match with a country the creator has actually worked from — 15pts
    const eligibleByCountry = f.categories.some((c) => !c.projectOriginCountry || (c.projectOriginCountry && creatorCountries.has(c.projectOriginCountry)));
    if (eligibleByCountry || f.categories.length === 0) score += 15;

    // Currently accepting submissions with a real (non-passed) deadline — 10pts baseline
    if (!upcomingDeadline || upcomingDeadline >= now) score += 10;

    return {
      festival: f,
      upcomingDeadline,
      matchVal: Math.max(5, Math.min(99, Math.round((score / maxScore) * 100))),
    };
  });

  scored.sort((a, b) => b.matchVal - a.matchVal || (a.upcomingDeadline?.getTime() ?? Infinity) - (b.upcomingDeadline?.getTime() ?? Infinity));

  const selected = scored.slice(0, 5);
  await applyTicketAvailability(prisma, selected.map(row => row.festival), now);
  const data = selected.map(({ festival: f, upcomingDeadline, matchVal }) => ({
    id: f.id,
    slug: f.slug,
    hasTickets: f.hasTickets,
    name: f.name,
    image: f.coverImage || f.logo || null,
    eventDate: formatEventRange(f.eventStartDate, f.eventEndDate),
    deadline: formatDeadline(upcomingDeadline),
    matchVal,
    membership: f.membership === "premium" ? "Premium" : f.membership === "pro" ? "Pro" : null,
  }));

  return NextResponse.json({ data });
}
