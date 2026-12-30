import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";

const bodySchema = z.object({ note: z.string().max(20000) });

export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const user = await prisma.user.findUnique({
    where: { id: session!.user.id },
    select: { organizerStickyNote: true },
  });
  return NextResponse.json({ data: { note: user?.organizerStickyNote ?? "" } });
}

export async function PATCH(request: Request) {
  const { session, error } = await requireOrganizer();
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
    data: { organizerStickyNote: parsed.data.note },
  });
  return NextResponse.json({ data: { ok: true } });
}
