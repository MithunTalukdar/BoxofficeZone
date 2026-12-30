import "dotenv/config";
import { prisma } from "../src/lib/auth";

/**
 * Seeds the Project Type / Category / Genre taxonomy that used to be
 * hardcoded in src/lib/filters.ts (projectFilters.PROJECT_TYPES/CATEGORIES
 * /GENRES), now that it's admin-managed via AdminProjectTaxonomyPanel.
 * Safe to re-run on production at any time — upserts by unique `name`,
 * never deletes or resets, so it never wipes rows an admin has since added
 * or edited. Deliberately kept separate from the schema migration and from
 * prisma/seed.ts so it can be applied independently.
 */

const PROJECT_TYPES = [
  "Film",
  "Documentary",
  "Dance",
  "Music",
  "Script",
  "Art & Craft",
  "Drama",
  "Workshop/Masterclass",
];

const CATEGORIES = [
  "Feature Film",
  "Short Film",
  "Documentary",
  "Animation",
  "Music Video",
  "Web Series",
  "Experimental",
  "Student Film",
  "Thriller",
  "Drama",
  "Comedy",
  "Action",
  "Adventure",
];

const GENRES = [
  "Action",
  "Comedy",
  "Drama",
  "Thriller",
  "Horror",
  "Mystery",
  "Romance",
  "Documentary",
  "Indie",
  "Art House",
  "Experimental",
  "Adventure",
  "Animation",
  "Musical",
  "Fantasy",
];

async function upsertOption(
  model: {
    findFirst(args: { where: { name: string }; select: { id: true } }): Promise<{ id: string } | null>;
    update(args: { where: { id: string }; data: { sortOrder: number } }): Promise<unknown>;
    create(args: { data: { name: string; sortOrder: number } }): Promise<unknown>;
  },
  name: string,
  sortOrder: number,
) {
  const existing = await model.findFirst({ where: { name }, select: { id: true } });
  if (existing) {
    await model.update({ where: { id: existing.id }, data: { sortOrder } });
  } else {
    await model.create({ data: { name, sortOrder } });
  }
}

async function main() {
  await Promise.all(PROJECT_TYPES.map((name, i) => upsertOption(prisma.projectTypeOption, name, i)));
  await Promise.all(CATEGORIES.map((name, i) => upsertOption(prisma.projectCategoryOption, name, i)));
  await Promise.all(GENRES.map((name, i) => upsertOption(prisma.projectGenreOption, name, i)));

  console.log(
    `Seeded ${PROJECT_TYPES.length} project types, ${CATEGORIES.length} categories, ${GENRES.length} genres.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
