import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("home-management", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ data: [] });

  const festivals = await prisma.festival.findMany({
    where: {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { organizer: { name: { contains: q, mode: "insensitive" } } },
      ],
    },
    select: {
      id: true,
      name: true,
      logo: true,
      coverImage: true,
      visibility: true,
      organizer: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ data: festivals });
}
