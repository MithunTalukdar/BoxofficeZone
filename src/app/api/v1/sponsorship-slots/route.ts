import { hasConfiguredDatabase } from "@/lib/db-configured";
import { applyTicketAvailability } from "@/lib/server/card-availability";
import { NextResponse } from "next/server";
import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import { prisma } from "@/lib/auth";
import { PROJECT_FULL_INCLUDE, mapDbProjectToPublicProject, type ProjectWithRelations } from "@/lib/project-mapper";
import { FESTIVAL_PUBLIC_INCLUDE, FESTIVAL_PUBLIC_WHERE } from "@/lib/server/public-festivals";
import { mapFestival } from "@/lib/festival-mapper";
import { isSponsorshipEntityType, isSponsorshipSlotName, SPONSORSHIP_SLOT_CAPS } from "@/lib/sponsorship-slots";
import { jsonMedia } from "@/lib/media-externalize";

// Public read for the four admin-managed sponsorship subcategories (sponsor
// grid, spotlight, featured, banner) — returns only currently-active
// (permanent or within-window) entries, in admin-set order.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const entityType = searchParams.get("entityType") ?? "";
  const slot = searchParams.get("slot") ?? "";
  if (!isSponsorshipEntityType(entityType) || !isSponsorshipSlotName(slot)) {
    return jsonMedia({ error: { code: "BAD_REQUEST", message: "Invalid entityType or slot." } }, { status: 400 });
  }

  if (!hasConfiguredDatabase()) return jsonMedia({ data: [] });

  const now = new Date();
  const rows = await prisma.sponsorshipSlot.findMany({
    where: {
      entityType,
      slot,
      AND: [
        { OR: [{ startAt: null }, { startAt: { lte: now } }] },
        { OR: [{ endAt: null }, { endAt: { gte: now } }] },
      ],
    },
    orderBy: { sortOrder: "asc" },
    take: SPONSORSHIP_SLOT_CAPS[slot],
  });

  // Only "banner" and "spotlight" support a custom image — everything else
  // always shows the linked project/festival's own image.
  const overrideByEntityId = new Map(
    (slot === "banner" || slot === "spotlight" ? rows : [])
      .map((r) => [r.projectId ?? r.festivalId, r.imageOverride] as const)
      .filter(([, image]) => !!image),
  );

  if (entityType === "project") {
    const ids = rows.map((r) => r.projectId).filter((id): id is string => !!id);
    if (ids.length === 0) return jsonMedia({ data: [] });
    const projects = await prisma.project.findMany({
      where: { id: { in: ids }, visibility: "public", suspended: false, creator: ACTIVE_ACCOUNT },
      include: { ...PROJECT_FULL_INCLUDE, creator: { include: { creatorProfile: true } } },
    });
    const byId = new Map(projects.map((p) => [p.id, p]));
    const ordered = ids.map((id) => byId.get(id)).filter((p): p is NonNullable<typeof p> => !!p);
    return jsonMedia({
      data: ordered.map(({ creator, ...rest }) => {
        const mapped = mapDbProjectToPublicProject(rest as unknown as ProjectWithRelations, creator);
        const override = overrideByEntityId.get(rest.id);
        return override ? { ...mapped, coverImage: override } : mapped;
      }),
    });
  }

  const ids = rows.map((r) => r.festivalId).filter((id): id is string => !!id);
  if (ids.length === 0) return jsonMedia({ data: [] });
  const festivals = await prisma.festival.findMany({
    where: { id: { in: ids }, visibility: "public", ...FESTIVAL_PUBLIC_WHERE },
    include: FESTIVAL_PUBLIC_INCLUDE,
  });
  await applyTicketAvailability(prisma, festivals);
  const byId = new Map(festivals.map((f) => [f.id, f]));
  const ordered = ids.map((id) => byId.get(id)).filter((f): f is NonNullable<typeof f> => !!f);
  return jsonMedia({
    data: ordered.map((f) => {
      const mapped = mapFestival(f);
      const override = overrideByEntityId.get(f.id);
      return override ? { ...mapped, image: override } : mapped;
    }),
  });
}
