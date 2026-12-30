import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";

const bodySchema = z.object({ projectId: z.string().min(1) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const { id } = await params;
  const list = await prisma.orgCustomList.findUnique({ where: { id } });
  if (!list || list.organizerId !== session!.user.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "List not found." } }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  await prisma.orgCustomListProject.upsert({
    where: { listId_projectId: { listId: id, projectId: parsed.data.projectId } },
    create: { listId: id, projectId: parsed.data.projectId },
    update: {},
  });

  return NextResponse.json({ data: { listId: id, projectId: parsed.data.projectId } }, { status: 201 });
}
