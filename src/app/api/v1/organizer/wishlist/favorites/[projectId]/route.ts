import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";

export async function DELETE(_request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const { projectId } = await params;
  await prisma.organizerFavorite.deleteMany({ where: { organizerId: session!.user.id, projectId } });

  return NextResponse.json({ data: { projectId } });
}
