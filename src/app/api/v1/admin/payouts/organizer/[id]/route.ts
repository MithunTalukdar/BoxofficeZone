import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getOrganizerAvailableBalance } from "@/lib/server/organizer-transactions";
import { getPayoutMethodExtras, mergePayoutSettingsWithExtras } from "@/lib/server/payout-method-extras";

// A single organizer's full payout profile — their saved payout method (full
// details, not a masked snapshot), live available balance, running totals
// by status, and every payout they've ever had (any type). Backs the
// organizer drill-down in AdminPayoutsPanel.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("payouts", "view");
  if (error) return error;
  const { id } = await params;

  const organizer = await prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true } });
  if (!organizer) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Organizer not found." } }, { status: 404 });
  }

  const [rawSettings, payouts, balance, extras] = await Promise.all([
    prisma.organizerPayoutSettings.findUnique({ where: { userId: id } }),
    prisma.payout.findMany({
      where: { organizerId: id },
      include: { festival: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    getOrganizerAvailableBalance(id),
    getPayoutMethodExtras("organizer", id),
  ]);
  const settings = rawSettings ? mergePayoutSettingsWithExtras(rawSettings, extras) : null;

  const totals = payouts.reduce(
    (acc, p) => {
      const net = Number(p.netAmount);
      if (p.status === "Pending") acc.pending += net;
      else if (p.status === "Approved") acc.approved += net;
      else if (p.status === "Paid") acc.paid += net;
      return acc;
    },
    { pending: 0, approved: 0, paid: 0 },
  );

  return NextResponse.json({ data: { organizer, settings, payouts, balance, totals } });
}
