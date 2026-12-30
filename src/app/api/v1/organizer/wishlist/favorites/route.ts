import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";

const bodySchema = z.object({ projectId: z.string().min(1) });

export async function POST(request: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  await prisma.organizerFavorite.upsert({
    where: { organizerId_projectId: { organizerId: session!.user.id, projectId: parsed.data.projectId } },
    create: { organizerId: session!.user.id, projectId: parsed.data.projectId },
    update: {},
  });

  return NextResponse.json({ data: { projectId: parsed.data.projectId } }, { status: 201 });
}
