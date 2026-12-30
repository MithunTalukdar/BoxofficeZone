import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";

// Public reference-data endpoint — Project Type options and the Categories /
// Genres that belong to each type, used by the Create/Edit Project forms and
// the public /projects browse filters. No auth required (read-only taxonomy).
//
//   projectTypes: ["Film", ...]
//   byType:       { Film: { categories: [...], genres: [...] }, ... }
//   categories / genres: the union across all types (for "All" filters)
//
// A row with no project type is a legacy "every type" entry (see the schema
// note on ProjectTypeOption); it is included under every type until the
// scope migration has run.
export async function GET() {
  if (!hasConfiguredDatabase()) return NextResponse.json({ data: { projectTypes: [], byType: {}, categories: [], genres: [] } });
  const [types, shared] = await Promise.all([
    prisma.projectTypeOption.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        categories: { orderBy: { sortOrder: "asc" } },
        genres: { orderBy: { sortOrder: "asc" } },
      },
    }),
    Promise.all([
      prisma.projectCategoryOption.findMany({ where: { projectTypeId: null }, orderBy: { sortOrder: "asc" } }),
      prisma.projectGenreOption.findMany({ where: { projectTypeId: null }, orderBy: { sortOrder: "asc" } }),
    ]),
  ]);
  const [sharedCategories, sharedGenres] = shared;

  const unique = (names: string[]) => Array.from(new Set(names));
  const byType: Record<string, { categories: string[]; genres: string[] }> = {};
  for (const t of types) {
    byType[t.name] = {
      categories: unique([...t.categories.map((c) => c.name), ...sharedCategories.map((c) => c.name)]),
      genres: unique([...t.genres.map((g) => g.name), ...sharedGenres.map((g) => g.name)]),
    };
  }

  return NextResponse.json({
    data: {
      projectTypes: types.map((t) => t.name),
      byType,
      categories: unique(Object.values(byType).flatMap((v) => v.categories)),
      genres: unique(Object.values(byType).flatMap((v) => v.genres)),
    },
  });
}
