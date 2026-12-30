import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { FESTIVAL_DETAIL_INCLUDE } from "@/lib/server/festival-detail-include";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("festivals", "view");
  if (error) return error;

  const { id } = await params;

  const festival = await prisma.festival.findUnique({
    where: { id },
    include: FESTIVAL_DETAIL_INCLUDE,
  });

  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
  }

  return NextResponse.json({ data: festival });
}
