import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";

const bodySchema = z.object({ email: z.string().email() });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Please enter a valid email address." } },
      { status: 400 },
    );
  }

  const existing = await prisma.user.findFirst({
    where: { email: { equals: parsed.data.email.trim(), mode: "insensitive" } },
    select: { id: true },
  });

  return NextResponse.json({ data: { exists: !!existing } });
}
