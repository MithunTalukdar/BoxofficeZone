import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const { id } = await params;
  const list = await prisma.orgCustomList.findUnique({ where: { id } });
  if (!list || list.organizerId !== session!.user.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "List not found." } }, { status: 404 });
  }

  await prisma.orgCustomList.delete({ where: { id } });

  return NextResponse.json({ data: { id } });
}
