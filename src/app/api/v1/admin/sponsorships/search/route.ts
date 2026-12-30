import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { isSponsorshipEntityType } from "@/lib/sponsorship-slots";

// Search-only lookup used by the admin Sponsorships panel to find a
// project/festival to place into a subcategory slot — never lists the full
// catalogue.
export async function GET(req: Request) {
  const { error } = await requireChannelPermission("sponsorships", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const entityType = searchParams.get("entityType") ?? "";
  const q = searchParams.get("q")?.trim() ?? "";

  if (!isSponsorshipEntityType(entityType)) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid entityType." } }, { status: 400 });
  }
  if (!q) {
    return NextResponse.json({ data: [] });
  }

  if (entityType === "project") {
    const projects = await prisma.project.findMany({
      where: {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { creator: { name: { contains: q, mode: "insensitive" } } },
        ],
      },
      select: { id: true, title: true, coverImage: true, creator: { select: { name: true } } },
      orderBy: { title: "asc" },
      take: 20,
    });
    return NextResponse.json({
      data: projects.map((p) => ({ id: p.id, title: p.title, image: p.coverImage, ownerName: p.creator.name })),
    });
  }

  const festivals = await prisma.festival.findMany({
    where: {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { organizer: { name: { contains: q, mode: "insensitive" } } },
      ],
    },
    select: { id: true, name: true, logo: true, coverImage: true, organizer: { select: { name: true } } },
    orderBy: { name: "asc" },
    take: 20,
  });
  return NextResponse.json({
    data: festivals.map((f) => ({ id: f.id, title: f.name, image: f.logo ?? f.coverImage, ownerName: f.organizer.name })),
  });
}
