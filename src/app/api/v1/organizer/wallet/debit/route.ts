import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";

const bodySchema = z.object({
  amount: z.number().positive(),
  reason: z.string().min(1),
});

// Self-service debit for paid features billed straight to the organizer's
// wallet (e.g. the streaming plan add-on) — unlike the admin wallet-adjust
// route, this only ever adds debt (never credits), and always attributes the
// resulting WalletAdjustment to the organizer themselves.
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

  const userId = session!.user.id;
  const reqHeaders = await headers();

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`;
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { organizerWalletDebt: true } });
    if (Number(user.organizerWalletDebt) > 0) {
      return { conflict: "OUTSTANDING_BALANCE" as const, adjustment: null };
    }
    const delta = Math.round(parsed.data.amount * 100) / 100;
    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: { organizerWalletDebt: { increment: delta } },
      select: { organizerWalletDebt: true },
    });
    const balanceAfter = Math.round(Number(updatedUser.organizerWalletDebt) * 100) / 100;
    const adjustment = await tx.walletAdjustment.create({
      data: { userId, role: "organizer", delta, reason: parsed.data.reason, balanceAfter, adminId: userId },
    });
    await logActivity(tx, {
      action: "wallet.debit",
      actor: { id: userId, role: "organizer", name: session!.user.name, email: session!.user.email },
      entityType: "WalletAdjustment",
      entityId: adjustment.id,
      summary: `${session!.user.name} paid $${delta.toFixed(2)} from their wallet — ${parsed.data.reason}.`,
      metadata: { amount: delta, reason: parsed.data.reason, balanceAfter },
      request: requestMeta(reqHeaders),
    });
    return { conflict: null, adjustment };
  });

  if (result.conflict === "OUTSTANDING_BALANCE" || !result.adjustment) {
    return NextResponse.json(
      { error: { code: "OUTSTANDING_BALANCE", message: "Clear your outstanding wallet balance before making another wallet purchase." } },
      { status: 409 },
    );
  }

  return NextResponse.json({ data: { balanceAfter: Number(result.adjustment.balanceAfter) } });
}
