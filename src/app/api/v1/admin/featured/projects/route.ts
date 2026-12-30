import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const MAX_FEATURED = 6;

export async function GET() {
  const { error } = await requireChannelPermission("featured-content", "view");
  if (error) return error;

  const featured = await prisma.featuredProject.findMany({
    include: {
      project: {
        select: {
          id: true,
          title: true,
          slug: true,
          coverImage: true,
          visibility: true,
          creator: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json({ data: featured });
}

const postSchema = z.object({
  projectId: z.string().min(1),
  startAt: z.string().datetime().nullable().optional(),
  endAt: z.string().datetime().nullable().optional(),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("featured-content", "edit");
  if (error) return error;

  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const { projectId, startAt, endAt } = parsed.data;

  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!project) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
  }

  const existing = await prisma.featuredProject.findUnique({ where: { projectId } });
  if (!existing) {
    const count = await prisma.featuredProject.count();
    if (count >= MAX_FEATURED) {
      return NextResponse.json({ error: { code: "LIMIT_REACHED", message: `You can feature at most ${MAX_FEATURED} projects. Remove one before adding another.` } }, { status: 409 });
    }
  }

  const featured = await prisma.featuredProject.upsert({
    where: { projectId },
    create: {
      projectId,
      startAt: startAt ? new Date(startAt) : null,
      endAt: endAt ? new Date(endAt) : null,
      sortOrder: await prisma.featuredProject.count(),
    },
    update: {
      startAt: startAt ? new Date(startAt) : null,
      endAt: endAt ? new Date(endAt) : null,
    },
  });

  return NextResponse.json({ data: featured });
}
