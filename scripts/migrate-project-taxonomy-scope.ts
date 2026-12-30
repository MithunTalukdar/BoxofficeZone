// One-off (2026-11-24): Project Categories and Genres now belong to a Project
// Type (like Event Types). The old lists were global, so every existing
// category/genre is copied onto every project type (nothing disappears for
// creators), then the global rows are removed. The admin can trim each type's
// list afterwards in Admin > Project Types & Categories.
// Safe to re-run: it only touches rows that still have no project type, and does
// nothing once there are none (the copies are created and the originals removed in
// one transaction).
//   Dry run:  bun scripts/migrate-project-taxonomy-scope.ts --dry-run
//   Apply:    bun scripts/migrate-project-taxonomy-scope.ts
// (Locally: npx tsx scripts/migrate-project-taxonomy-scope.ts [--dry-run])
import "dotenv/config";
import { prisma } from "../src/lib/auth";

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const [types, globalCategories, globalGenres] = await Promise.all([
    prisma.projectTypeOption.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    prisma.projectCategoryOption.findMany({ where: { projectTypeId: null }, orderBy: { sortOrder: "asc" } }),
    prisma.projectGenreOption.findMany({ where: { projectTypeId: null }, orderBy: { sortOrder: "asc" } }),
  ]);

  console.log(`Project types: ${types.length}`);
  console.log(`Global categories: ${globalCategories.length} -> ${globalCategories.length * types.length} scoped rows`);
  console.log(`Global genres: ${globalGenres.length} -> ${globalGenres.length * types.length} scoped rows`);

  if (globalCategories.length === 0 && globalGenres.length === 0) {
    console.log("Nothing to migrate.");
    return;
  }
  if (types.length === 0) {
    console.log("No project types exist, so the global rows are left as they are.");
    return;
  }
  if (dryRun) {
    console.log("Dry run — nothing changed.");
    return;
  }

  await prisma.$transaction(async (tx) => {
    for (const t of types) {
      await tx.projectCategoryOption.createMany({
        data: globalCategories.map((c) => ({ projectTypeId: t.id, name: c.name, sortOrder: c.sortOrder })),
      });
      await tx.projectGenreOption.createMany({
        data: globalGenres.map((g) => ({ projectTypeId: t.id, name: g.name, sortOrder: g.sortOrder })),
      });
    }
    await tx.projectCategoryOption.deleteMany({ where: { projectTypeId: null } });
    await tx.projectGenreOption.deleteMany({ where: { projectTypeId: null } });
  });
  console.log("Done.");
}

main().finally(() => process.exit(0));
