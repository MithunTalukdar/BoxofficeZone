import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

export async function DELETE(_request: Request, { params }: { params: Promise<{ festivalId: string }> }) {
  const { creatorId, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const { festivalId } = await params;
  await prisma.creatorFavorite.deleteMany({ where: { creatorId: creatorId!, festivalId } });

  return NextResponse.json({ data: { festivalId } });
}
