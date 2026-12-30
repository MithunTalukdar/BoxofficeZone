import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { PROJECT_FULL_INCLUDE, mapDbProjectToPublicProject } from "@/lib/project-mapper";

export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const lists = await prisma.orgCustomList.findMany({
    where: { organizerId: session!.user.id },
    include: {
      projects: {
        where: { project: { visibility: "public", suspended: false, creator: { suspended: false, deletionScheduledAt: null } } },
        orderBy: { sortOrder: "asc" },
        include: { project: { include: { ...PROJECT_FULL_INCLUDE, creator: { include: { creatorProfile: true } } } } },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const data = lists.map((l) => ({
    id: l.id,
    name: l.name,
    description: l.description ?? "",
    projects: l.projects.map((p) => {
      const { creator, ...rest } = p.project;
      return mapDbProjectToPublicProject(rest, creator);
    }),
  }));

  return NextResponse.json({ data });
}

const bodySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export async function POST(request: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const list = await prisma.orgCustomList.create({
    data: {
      organizerId: session!.user.id,
      name: parsed.data.name,
      description: parsed.data.description || null,
    },
  });

  return NextResponse.json({ data: { id: list.id, name: list.name, description: list.description ?? "", projects: [] } }, { status: 201 });
}
