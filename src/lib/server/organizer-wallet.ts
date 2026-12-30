import type { Prisma, PrismaClient } from "@/generated/prisma/client";

type DbClient = PrismaClient | Prisma.TransactionClient;

// Whenever real revenue lands for an organizer — a ticket sale, a submission
// fee, a donation — this pays down any outstanding "Pay Later" wallet debt
// from it first, the same way a bank sweeps an incoming deposit against an
// overdraft before it's available to spend. Never touches a credit (debt
// already <= 0), and only ever reduces debt toward zero by at most the debt
// itself — the rest of the revenue isn't otherwise tracked as a spendable
// balance here (see OrgPayoutsPanel for how it's aggregated for display).
// Call inside the same transaction that creates the revenue record, with
// `revenueUsd` already converted from whatever currency the festival prices
// in (organizerWalletDebt is USD-denominated, same as every other wallet
// ledger in the app).
export async function settleOrganizerDebtFromRevenue(tx: DbClient, organizerId: string, revenueUsd: number) {
  if (!(revenueUsd > 0)) return;
  await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${organizerId} FOR UPDATE`;
  const user = await tx.user.findUniqueOrThrow({ where: { id: organizerId }, select: { organizerWalletDebt: true } });
  const debt = Number(user.organizerWalletDebt);
  if (debt <= 0) return;

  const settled = Math.round(Math.min(debt, revenueUsd) * 100) / 100;
  const updatedUser = await tx.user.update({
    where: { id: organizerId },
    data: { organizerWalletDebt: { decrement: settled } },
    select: { organizerWalletDebt: true },
  });
  const newBalance = Math.round(Number(updatedUser.organizerWalletDebt) * 100) / 100;
  await tx.walletAdjustment.create({
    data: {
      userId: organizerId,
      role: "organizer",
      delta: -settled,
      reason: "Auto-settled from incoming revenue",
      balanceAfter: newBalance,
      adminId: "system",
    },
  });
}
