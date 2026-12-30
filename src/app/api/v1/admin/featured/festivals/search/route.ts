import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("featured-content", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ data: [] });

  const featuredIds = (await prisma.featuredFestival.findMany({ select: { festivalId: true } })).map((f) => f.festivalId);

  const festivals = await prisma.festival.findMany({
    where: {
      id: { notIn: featuredIds },
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { organizer: { name: { contains: q, mode: "insensitive" } } },
        { organizer: { organizerProfile: { orgName: { contains: q, mode: "insensitive" } } } },
      ],
    },
    select: {
      id: true,
      name: true,
      logo: true,
      visibility: true,
      organizer: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ data: festivals });
}
