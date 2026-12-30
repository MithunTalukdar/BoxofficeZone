import { NextResponse } from "next/server";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { getCreatorWalletSummary } from "@/lib/server/creator-earnings";
import { getCreatorAvailableBalance } from "@/lib/server/creator-payouts";

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("finance", "view");
  if (error) return error;

  const [{ balance, owed, earnings }, { available }] = await Promise.all([
    getCreatorWalletSummary(creatorId!),
    getCreatorAvailableBalance(creatorId!),
  ]);

  return NextResponse.json({
    data: {
      balance,
      available,
      owed,
      earnings: earnings.map((e) => ({
        id: e.id,
        date: e.createdAt.toISOString(),
        project: e.projectTitle,
        festival: e.festivalName,
        grossAmount: Number(e.grossAmount),
        platformFee: Number(e.platformFee),
        netAmount: Number(e.netAmount),
        currency: e.currency,
        netAmountUsd: Number(e.netAmountUsd),
      })),
    },
  });
}
