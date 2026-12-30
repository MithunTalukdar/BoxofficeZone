import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireChannelPermission("support", "view");
  if (error) return error;

  const grouped = await prisma.supportTicket.groupBy({
    by: ["submitterType"],
    where: { unreadForAdmin: true },
    _count: { _all: true },
  });

  const counts = { creator: 0, organizer: 0 };
  for (const g of grouped) {
    if (g.submitterType === "creator") counts.creator = g._count._all;
    if (g.submitterType === "organizer") counts.organizer = g._count._all;
  }

  return NextResponse.json({ data: { ...counts, total: counts.creator + counts.organizer } });
}
