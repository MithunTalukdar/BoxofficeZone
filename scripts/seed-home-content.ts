import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const FESTIVAL_WHERE = { visibility: "public", approvalStatus: "approved", suspended: false } as const;
const PROJECT_WHERE = { visibility: "public", suspended: false } as const;

async function seedFestivalSlot(slot: string, max: number, festivalIds: string[]) {
  const existingCount = await prisma.homeSlot.count({ where: { slot } });
  if (existingCount > 0) {
    console.log(`[${slot}] already has ${existingCount} row(s) — skipping.`);
    return;
  }
  const ids = festivalIds.slice(0, max);
  for (let i = 0; i < ids.length; i++) {
    await prisma.homeSlot.create({ data: { slot, festivalId: ids[i], sortOrder: i } });
  }
  console.log(`[${slot}] seeded ${ids.length} festival(s).`);
}

async function main() {
  const now = new Date();

  const onHomeFestivals = await prisma.festival.findMany({
    where: { ...FESTIVAL_WHERE, isOnHome: true },
    select: { id: true, name: true, openDate: true, submissionCloseDate: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });

  const allPublicFestivals = await prisma.festival.findMany({
    where: FESTIVAL_WHERE,
    select: { id: true, name: true, openDate: true, submissionCloseDate: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });

  // Prefer isOnHome-flagged festivals (the old admin-visible signal); fall
  // back to any public/approved festival so sections aren't empty on a
  // fresh DB that never used that flag.
  const pool = onHomeFestivals.length > 0 ? onHomeFestivals : allPublicFestivals;
  const poolIds = pool.map((f) => f.id);

  console.log(`Found ${allPublicFestivals.length} public/approved festival(s), ${onHomeFestivals.length} flagged isOnHome.`);

  // Hero — first 3.
  await seedFestivalSlot("hero", 3, poolIds);

  // Just Opened — festivals whose submission window is currently open
  // (deadline still ahead), newest first; falls back to the general pool.
  const openFestivals = pool.filter((f) => !f.submissionCloseDate || f.submissionCloseDate.getTime() >= now.getTime());
  await seedFestivalSlot("showcase-new", 6, (openFestivals.length > 0 ? openFestivals : pool).map((f) => f.id));

  // Coming Soon — festivals that open in the future; falls back to the
  // remainder of the pool not already used for "showcase-new" so the tab
  // isn't just an empty duplicate.
  const usedForNew = new Set((openFestivals.length > 0 ? openFestivals : pool).slice(0, 6).map((f) => f.id));
  const upcomingFestivals = pool.filter((f) => f.openDate && f.openDate.getTime() > now.getTime());
  const upcomingPool = (upcomingFestivals.length > 0 ? upcomingFestivals : pool.filter((f) => !usedForNew.has(f.id)));
  await seedFestivalSlot("showcase-upcoming", 6, upcomingPool.map((f) => f.id));

  // Gallery — as many as available, up to 10.
  await seedFestivalSlot("gallery", 10, poolIds);

  // Projects — prefer currently-sponsored projects (they were the ones
  // shown with the gold ribbon in the old mock data), then fill with the
  // newest public projects.
  const existingProjectSlotCount = await prisma.homeSlot.count({ where: { slot: "projects" } });
  if (existingProjectSlotCount > 0) {
    console.log(`[projects] already has ${existingProjectSlotCount} row(s) — skipping.`);
  } else {
    const sponsoredProjects = await prisma.project.findMany({
      where: { ...PROJECT_WHERE, sponsorshipSlots: { some: { entityType: "project", slot: "sponsor" } } },
      select: { id: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    });
    const remaining = 6 - sponsoredProjects.length;
    const fillerProjects = remaining > 0
      ? await prisma.project.findMany({
          where: { ...PROJECT_WHERE, id: { notIn: sponsoredProjects.map((p) => p.id) } },
          select: { id: true },
          orderBy: { createdAt: "desc" },
          take: remaining,
        })
      : [];
    const projectIds = [...sponsoredProjects, ...fillerProjects].map((p) => p.id);
    for (let i = 0; i < projectIds.length; i++) {
      await prisma.homeSlot.create({ data: { slot: "projects", projectId: projectIds[i], sortOrder: i } });
    }
    console.log(`[projects] seeded ${projectIds.length} project(s) (${sponsoredProjects.length} sponsored).`);
  }

  // Spotlight — one active row, preferring a sponsored/accredited festival
  // (most "spotlight-worthy"), else just the first available.
  const existingSpotlightCount = await prisma.homeSpotlight.count();
  if (existingSpotlightCount > 0) {
    console.log(`[spotlight] already has ${existingSpotlightCount} row(s) — skipping.`);
  } else if (allPublicFestivals.length > 0) {
    const best = await prisma.festival.findFirst({
      where: FESTIVAL_WHERE,
      orderBy: [{ isSponsored: "desc" }, { isAccredited: "desc" }, { createdAt: "desc" }],
      select: { id: true, name: true },
    });
    if (best) {
      await prisma.homeSpotlight.create({ data: { festivalId: best.id, mediaType: "photo", isActive: true } });
      console.log(`[spotlight] seeded with "${best.name}".`);
    }
  } else {
    console.log("[spotlight] no public festivals available — skipped.");
  }

  console.log("Done.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
