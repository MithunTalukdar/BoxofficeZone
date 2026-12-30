import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; festivalId: string }> }) {
  const { creatorId, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const { id, festivalId } = await params;
  const list = await prisma.customList.findUnique({ where: { id } });
  if (!list || list.creatorId !== creatorId!) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "List not found." } }, { status: 404 });
  }

  await prisma.customListFestival.deleteMany({ where: { listId: id, festivalId } });

  return NextResponse.json({ data: { listId: id, festivalId } });
}
