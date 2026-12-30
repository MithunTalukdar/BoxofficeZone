import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";

const bodySchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["creator", "organizer"]),
  delta: z.number().refine((n) => n !== 0, "Amount must be non-zero."),
  reason: z.string().min(1),
});

export async function POST(request: Request) {
  const { session, error } = await requireChannelPermission("wallet", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const { userId, role, delta, reason } = parsed.data;
  const debtField = role === "creator" ? "creatorWalletDebt" : "organizerWalletDebt";
  const reqMeta = requestMeta(await headers());

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`;
    const roundedDelta = Math.round(delta * 100) / 100;
    // A real signed ledger, not clamped — the admin can push this negative
    // (a credit owed to the user) just as freely as positive (debt owed by
    // the user), per their judgment.
    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: { [debtField]: { increment: roundedDelta } },
      select: { [debtField]: true },
    });
    const balanceAfter = Math.round(Number((updatedUser as Record<string, unknown>)[debtField]) * 100) / 100;
    const adjustment = await tx.walletAdjustment.create({
      data: { userId, role, delta: roundedDelta, reason, balanceAfter, adminId: session!.user.id },
    });

    await logActivity(tx, {
      action: "wallet.adjust",
      actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
      entityType: "User",
      entityId: userId,
      summary: `Admin adjusted ${role} wallet by ${delta >= 0 ? "+" : ""}${delta} (${reason}).`,
      metadata: { role, delta, reason, balanceAfter },
      request: reqMeta,
    });

    return adjustment;
  });

  return NextResponse.json({ data: { id: result.id, balanceAfter: Number(result.balanceAfter) } });
}
