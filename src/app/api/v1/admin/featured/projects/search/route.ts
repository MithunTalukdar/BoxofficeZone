import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("featured-content", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ data: [] });

  const featuredIds = (await prisma.featuredProject.findMany({ select: { projectId: true } })).map((f) => f.projectId);

  const projects = await prisma.project.findMany({
    where: {
      id: { notIn: featuredIds },
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { creator: { name: { contains: q, mode: "insensitive" } } },
        { creator: { creatorProfile: { username: { contains: q, mode: "insensitive" } } } },
      ],
    },
    select: {
      id: true,
      title: true,
      coverImage: true,
      visibility: true,
      creator: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ data: projects });
}
