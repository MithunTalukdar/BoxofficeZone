import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; projectId: string }> }) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const { id, projectId } = await params;
  const list = await prisma.orgCustomList.findUnique({ where: { id } });
  if (!list || list.organizerId !== session!.user.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "List not found." } }, { status: 404 });
  }

  await prisma.orgCustomListProject.deleteMany({ where: { listId: id, projectId } });

  return NextResponse.json({ data: { listId: id, projectId } });
}
