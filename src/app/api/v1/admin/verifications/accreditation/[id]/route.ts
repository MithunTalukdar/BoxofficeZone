import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  reviewNote: z.string().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("verifications", "edit");
  if (error) return error;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const existing = await prisma.festivalAccreditationVerification.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Verification request not found." } }, { status: 404 });
  }

  const { status, reviewNote } = parsed.data;

  const [updated] = await prisma.$transaction([
    prisma.festivalAccreditationVerification.update({
      where: { id },
      data: { status, reviewedAt: new Date(), reviewedById: session!.user.id, reviewNote: reviewNote ?? null },
    }),
    prisma.festival.update({ where: { id: existing.festivalId }, data: { isAccredited: status === "approved" } }),
  ]);

  return NextResponse.json({ data: updated });
}
