import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Typeahead for the admin "Grant Bonus Storage" flow — mirrors
// /api/v1/admin/video-storage/organizer-search for the creator side.
export async function GET(req: Request) {
  const { error } = await requireChannelPermission("video-storage", "view");
  if (error) return error;

  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ data: [] });

  const users = await prisma.user.findMany({
    where: {
      role: "creator",
      OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }],
    },
    select: {
      id: true,
      name: true,
      email: true,
      creatorMembership: true,
      creatorStorageGrant: { select: { bonusGB: true, adminNote: true } },
    },
    take: 15,
    orderBy: { name: "asc" },
  });

  return NextResponse.json({
    data: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      tier: u.creatorMembership,
      bonusGB: u.creatorStorageGrant?.bonusGB ?? 0,
      adminNote: u.creatorStorageGrant?.adminNote ?? null,
    })),
  });
}
