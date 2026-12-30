import { LISTED_FESTIVAL_WHERE } from "@/lib/server/public-festivals";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

const bodySchema = z.object({ festivalId: z.string().min(1) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { creatorId, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const { id } = await params;
  const list = await prisma.customList.findUnique({ where: { id } });
  if (!list || list.creatorId !== creatorId!) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "List not found." } }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const festival = await prisma.festival.findFirst({
    where: { ...LISTED_FESTIVAL_WHERE, id: parsed.data.festivalId },
    select: { id: true },
  });
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival unavailable." } }, { status: 404 });
  }

  await prisma.customListFestival.upsert({
    where: { listId_festivalId: { listId: id, festivalId: parsed.data.festivalId } },
    create: { listId: id, festivalId: parsed.data.festivalId },
    update: {},
  });

  return NextResponse.json({ data: { listId: id, festivalId: parsed.data.festivalId } }, { status: 201 });
}
