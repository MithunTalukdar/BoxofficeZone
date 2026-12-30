import { hasConfiguredDatabase } from "@/lib/db-configured";
import { applyTicketAvailability } from "@/lib/server/card-availability";
import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import { prisma } from "@/lib/auth";
import { isHomeSlotId, HOME_SLOTS } from "@/lib/home-slots";
import { FESTIVAL_PUBLIC_INCLUDE } from "@/lib/server/public-festivals";
import { mapFestival } from "@/lib/festival-mapper";
import { PROJECT_FULL_INCLUDE, mapDbProjectToPublicProject, type ProjectWithRelations } from "@/lib/project-mapper";
import { jsonMedia } from "@/lib/media-externalize";
import { projectData } from "@/lib/data";
import { activeHomeWindow, previewFestivals } from "@/lib/server/home-festivals";

// Spotlight cards need no media links, contact details or full profile.
function spotlightCard({ id, slug, title, coverImage, creatorName, projectType, membership, isSponsored }: ReturnType<typeof mapDbProjectToPublicProject>) {
  return { id, slug, title, coverImage, creatorName, projectType, membership, isSponsored };
}

export async function GET(_req: Request, { params }: { params: Promise<{ slot: string }> }) {
  const { slot } = await params;
  if (!isHomeSlotId(slot)) {
    return jsonMedia({ error: { code: "NOT_FOUND", message: "Unknown homepage slot." } }, { status: 404 });
  }
  const config = HOME_SLOTS[slot];

  if (!hasConfiguredDatabase()) {
    if (slot !== "projects") return jsonMedia({ data: previewFestivals(slot) });
    const picks = projectData.filter((p) => p.isOnHome);
    return jsonMedia({ data: (picks.length ? picks : projectData).slice(0, config.max).map(spotlightCard) });
  }

  const max = (await prisma.homeSlotCapacity.findUnique({ where: { slot } }))?.capacity ?? config.max;
  const now = new Date();
  const rows = await prisma.homeSlot.findMany({
    where: {
      slot,
      ...activeHomeWindow(now),
    },
    orderBy: { sortOrder: "asc" },
  });

  if (config.kind === "festival") {
    const ids = rows.map((r) => r.festivalId).filter((id): id is string => !!id);
    if (ids.length === 0) return jsonMedia({ data: [] });
    const festivals = await prisma.festival.findMany({
      where: { id: { in: ids }, visibility: "public", approvalStatus: "approved", suspended: false, organizer: ACTIVE_ACCOUNT },
      include: FESTIVAL_PUBLIC_INCLUDE,
    });
    const byId = new Map(festivals.map((f) => [f.id, f]));
    const ordered = ids.map((id) => byId.get(id)).filter((f): f is NonNullable<typeof f> => !!f);
    await applyTicketAvailability(prisma, ordered);
    return jsonMedia({ data: ordered.slice(0, max).map((f) => mapFestival(f)) });
  }

  const ids = rows.map((r) => r.projectId).filter((id): id is string => !!id);
  if (ids.length === 0) return jsonMedia({ data: [] });
  const projects = await prisma.project.findMany({
    where: { id: { in: ids }, visibility: "public", suspended: false, creator: ACTIVE_ACCOUNT },
    include: { ...PROJECT_FULL_INCLUDE, creator: { include: { creatorProfile: true } } },
  });
  const byId = new Map(projects.map((p) => [p.id, p]));
  const ordered = ids.map((id) => byId.get(id)).filter((p): p is NonNullable<typeof p> => !!p);
  return jsonMedia({
    data: ordered.slice(0, max).map(({ creator, ...rest }) => spotlightCard(mapDbProjectToPublicProject(rest as unknown as ProjectWithRelations, creator))),
  });
}
