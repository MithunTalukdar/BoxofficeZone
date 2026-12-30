import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { festivalFilters } from "@/lib/filters";

// Public reference-data endpoint — Event Types with their scoped Category and
// Genre options. No auth required (read-only taxonomy), cached briefly since
// it changes rarely. Will become editable from the super admin panel once
// that exists; until then it's seeded directly in the database.
export async function GET() {
  if (!hasConfiguredDatabase()) {
    const categories = festivalFilters.CATEGORIES.filter((c) => c !== "All");
    const genres = festivalFilters.GENRES.filter((g) => g !== "All");
    return NextResponse.json({
      data: festivalFilters.EVENT_TYPES.filter((t) => t !== "All").map((name) => ({
        name,
        categories,
        genres,
      })),
    });
  }
  const types = await prisma.eventType.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      categories: { orderBy: { sortOrder: "asc" } },
      genres: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!types.length) return NextResponse.json({ data:festivalFilters.EVENT_TYPES.filter(t=>t!=="All").map(name=>({name,categories:festivalFilters.CATEGORIES.filter(c=>c!=="All"),genres:festivalFilters.GENRES.filter(g=>g!=="All")})) });
  return NextResponse.json({
    data: types.map((t) => ({
      name: t.name,
      categories: t.categories.map((c) => c.name),
      genres: t.genres.map((g) => g.name),
    })),
  });
}
