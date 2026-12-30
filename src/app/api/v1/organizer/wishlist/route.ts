import { NextResponse } from "next/server";
import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { PROJECT_FULL_INCLUDE, mapDbProjectToPublicProject } from "@/lib/project-mapper";

const RECOMMENDATION_LIMIT = 3;

export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const projectInclude = { ...PROJECT_FULL_INCLUDE, creator: { include: { creatorProfile: true } } };

  const favoriteRows = await prisma.organizerFavorite.findMany({
    where: { organizerId: session!.user.id, project: { visibility: "public", suspended: false, creator: ACTIVE_ACCOUNT } },
    include: { project: { include: projectInclude } },
    orderBy: { createdAt: "desc" },
  });
  const favoriteIds = new Set(favoriteRows.map((r) => r.projectId));

  const candidates = await prisma.project.findMany({
    where: { visibility: "public", suspended: false, creator: ACTIVE_ACCOUNT, id: { notIn: [...favoriteIds] } },
    include: projectInclude,
    orderBy: { createdAt: "desc" },
    take: RECOMMENDATION_LIMIT,
  });

  return NextResponse.json({
    data: {
      favorites: favoriteRows.map((r) => {
        const { creator, ...rest } = r.project;
        return mapDbProjectToPublicProject(rest, creator);
      }),
      recommendations: candidates.map(({ creator, ...rest }) => mapDbProjectToPublicProject(rest, creator)),
    },
  });
}
