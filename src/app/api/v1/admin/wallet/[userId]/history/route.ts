import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET(req: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { error } = await requireChannelPermission("wallet", "view");
  if (error) return error;
  const { userId } = await params;
  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role") === "organizer" ? "organizer" : "creator";

  const adjustments = await prisma.walletAdjustment.findMany({
    where: { userId, role },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const admins = await prisma.user.findMany({
    where: { id: { in: adjustments.map((a) => a.adminId) } },
    select: { id: true, name: true },
  });
  const adminNameById = new Map(admins.map((a) => [a.id, a.name]));

  type HistoryRow = { id: string; delta: number; reason: string; balanceAfter: number | null; source: "Admin" | "Prize"; adminName: string; createdAt: string };

  const adjustmentRows: HistoryRow[] = adjustments.map((a) => ({
    id: a.id,
    delta: Number(a.delta),
    reason: a.reason,
    balanceAfter: Number(a.balanceAfter) as number | null,
    source: "Admin" as const,
    adminName: adminNameById.get(a.adminId) ?? "Admin",
    createdAt: a.createdAt.toISOString(),
  }));

  // Real, system-credited money — festival prize/award payouts — only ever
  // applies to the creator-side ledger. Merged in alongside admin
  // adjustments so an admin sees the whole picture of why a balance moved,
  // not just the manual corrections. There's no reliable running
  // "balanceAfter" to show for these (other real spends, like a wallet-paid
  // donation or marketing booking, also move creatorWalletDebt without their
  // own audit row at all) — balanceAfter is left null rather than guessed.
  let earningRows: HistoryRow[] = [];
  if (role === "creator") {
    const earnings = await prisma.creatorEarning.findMany({
      where: { creatorId: userId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    earningRows = earnings.map((e) => ({
      id: e.id,
      delta: -Number(e.netAmountUsd),
      reason: `Prize awarded — "${e.projectTitle}" at ${e.festivalName}`,
      balanceAfter: null,
      source: "Prize" as const,
      adminName: "System (Prize Award)",
      createdAt: e.createdAt.toISOString(),
    }));
  }

  const data = [...adjustmentRows, ...earningRows]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 100);

  return NextResponse.json({ data });
}
