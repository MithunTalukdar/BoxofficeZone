import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreator } from "@/lib/creator-auth";

const bodySchema = z.object({ note: z.string().max(20000) });

export async function GET() {
  const { session, error } = await requireCreator();
  if (error) return error;

  const user = await prisma.user.findUnique({
    where: { id: session!.user.id },
    select: { creatorStickyNote: true },
  });
  return NextResponse.json({ data: { note: user?.creatorStickyNote ?? "" } });
}

export async function PATCH(request: Request) {
  const { session, error } = await requireCreator();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  await prisma.user.update({
    where: { id: session!.user.id },
    data: { creatorStickyNote: parsed.data.note },
  });
  return NextResponse.json({ data: { ok: true } });
}
