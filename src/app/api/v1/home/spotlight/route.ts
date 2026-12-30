import { hasConfiguredDatabase } from "@/lib/db-configured";
import { applyTicketAvailability } from "@/lib/server/card-availability";
import { NextResponse } from "next/server";
import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import { prisma } from "@/lib/auth";
import { FESTIVAL_PUBLIC_INCLUDE } from "@/lib/server/public-festivals";
import { mapFestival } from "@/lib/festival-mapper";
import { jsonMedia } from "@/lib/media-externalize";
import { festivalData } from "@/lib/data";

export async function GET() {
  if (!hasConfiguredDatabase()) {
    const fest = festivalData[0];
    if (!fest) return jsonMedia({ data: null });
    return jsonMedia({
      data: {
        festival: fest,
        mediaType: "photo" as const,
        videoUrl: null,
        photoUrl: fest.image || fest.logo,
        description: fest.description ?? "",
        badges: fest.tags ?? [],
        awardsCount: fest.awards?.length ?? 0,
        countriesCount: 24,
      },
    });
  }
  const now = new Date();

  // Candidates currently inside their visibility window (or unscheduled).
  // A scheduled row takes over automatically once its window opens, and
  // steps back out once it closes — no manual re-toggling required. Among
  // eligible rows, the admin's manual "Make Active" pick wins if it's
  // currently eligible; otherwise the most recently-started one wins, which
  // lets a scheduled row silently take over from the default active one.
  const candidates = await prisma.homeSpotlight.findMany({
    where: {
      festival: { visibility: "public", approvalStatus: "approved", suspended: false, organizer: ACTIVE_ACCOUNT },
      AND: [
        { OR: [{ startAt: null }, { startAt: { lte: now } }] },
        { OR: [{ endAt: null }, { endAt: { gte: now } }] },
      ],
    },
    orderBy: [{ startAt: { sort: "desc", nulls: "last" } }, { updatedAt: "desc" }],
  });
  const spotlight = candidates.find((c) => c.isActive) ?? candidates[0];
  if (!spotlight) return jsonMedia({ data: null });

  const festival = await prisma.festival.findUnique({
    where: { id: spotlight.festivalId },
    include: FESTIVAL_PUBLIC_INCLUDE,
  });
  if (!festival) return jsonMedia({ data: null });

  await applyTicketAvailability(prisma, [festival]);
  const mapped = mapFestival(festival);

  const countryRows = await prisma.submission.findMany({
    where: { festivalId: festival.id, country: { not: null } },
    select: { country: true },
    distinct: ["country"],
  });

  return jsonMedia({
    data: {
      festival: mapped,
      mediaType: spotlight.mediaType,
      videoUrl: spotlight.videoUrl,
      photoUrl: spotlight.photoUrl || mapped.image || mapped.logo,
      description: spotlight.descriptionOverride || mapped.description,
      badges: spotlight.badges,
      awardsCount: mapped.awards?.length ?? 0,
      countriesCount: countryRows.length,
    },
  });
}
