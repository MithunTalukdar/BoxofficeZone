import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Combined read for AdminProjectTaxonomyPanel's initial load: every Project
// Type with its own Categories and Genres. Mutations go through the per-model
// routes: /api/v1/admin/project-types, /project-categories, /project-genres.
export async function GET() {
  const { error } = await requireChannelPermission("project-taxonomy", "view");
  if (error) return error;

  const types = await prisma.projectTypeOption.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      categories: { orderBy: { sortOrder: "asc" } },
      genres: { orderBy: { sortOrder: "asc" } },
    },
  });

  return NextResponse.json({ data: types });
}
