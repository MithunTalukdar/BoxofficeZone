import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { HOME_SLOTS, isHomeSlotId } from "@/lib/home-slots";

export async function GET(req: Request, { params }: { params: Promise<{ slot: string }> }) {
  const { error } = await requireChannelPermission("home-management", "view");
  if (error) return error;

  const { slot } = await params;
  if (!isHomeSlotId(slot)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Unknown homepage slot." } }, { status: 404 });
  }
  const config = HOME_SLOTS[slot];

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ data: [] });

  const takenIds = (
    await prisma.homeSlot.findMany({
      where: { slot },
      select: { festivalId: true, projectId: true },
    })
  ).map((r) => (config.kind === "festival" ? r.festivalId : r.projectId))
    .filter((id): id is string => !!id);

  if (config.kind === "festival") {
    const festivals = await prisma.festival.findMany({
      where: {
        id: { notIn: takenIds },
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

  const projects = await prisma.project.findMany({
    where: {
      id: { notIn: takenIds },
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { creator: { name: { contains: q, mode: "insensitive" } } },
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
