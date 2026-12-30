import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { FESTIVAL_PUBLIC_WHERE } from "@/lib/server/public-festivals";
import { jsonMedia } from "@/lib/media-externalize";

export async function GET() {
  if (!hasConfiguredDatabase()) return jsonMedia({ data: [] });
  const festivals = await prisma.festival.findMany({
    where: { acceptSubmissions: true, visibility: "public", ...FESTIVAL_PUBLIC_WHERE },
    select: {
      id: true,
      name: true,
      slug: true,
      coverImage: true,
      submissionCloseDate: true,
      categories: { select: { id: true, name: true }, orderBy: { sortOrder: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return jsonMedia({ data: festivals });
}
