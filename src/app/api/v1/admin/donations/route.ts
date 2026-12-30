import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { computePayoutReferences, type PayoutRefItem } from "@/lib/server/festival-payout-tracking";

// Platform-wide donation tracker — every festival donation, who made it (a
// real account when signed in, otherwise exactly the guest name/email they
// typed in), which gateway paid for it, and whether that money has already
// landed in a real ($100+) organizer payout or is still Pending. Read-only.
const MAX_ROWS = 500;

export async function GET(request: Request) {
  const { error } = await requireChannelPermission("donations", "view");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const festivalId = searchParams.get("festivalId")?.trim() ?? "";
  const paidVia = searchParams.get("paidVia")?.trim() ?? "";

  const where = {
    ...(festivalId ? { festivalId } : {}),
    ...(paidVia ? { paidVia } : {}),
    ...(q
      ? {
          OR: [
            { donorName: { contains: q, mode: "insensitive" as const } },
            { donorEmail: { contains: q, mode: "insensitive" as const } },
            { bookingRef: { contains: q, mode: "insensitive" as const } },
            { donor: { name: { contains: q, mode: "insensitive" as const } } },
            { donor: { email: { contains: q, mode: "insensitive" as const } } },
            { festival: { name: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [donations, totalCount, totalAmountAgg] = await Promise.all([
    prisma.donation.findMany({
      where,
      include: {
        festival: { select: { id: true, name: true, slug: true, organizer: { select: { name: true } } } },
        donor: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: MAX_ROWS,
    }),
    prisma.donation.count({ where }),
    prisma.donation.aggregate({ where, _sum: { amount: true } }),
  ]);

  const festivalOptions = await prisma.festival.findMany({
    where: { donations: { some: {} } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  // Payout status/reference is computed per festival, combining that
  // festival's full revenue (submissions + tickets + donations) — the same
  // inputs the organizer's own Payouts page buckets — so a donation shows
  // exactly the payout period it actually landed in.
  const festivalIds = Array.from(new Set(donations.map((d) => d.festivalId)));
  const payoutRefByDonationId = new Map<string, { status: "Pending" | "Paid"; period: string | null }>();

  await Promise.all(
    festivalIds.map(async (fid) => {
      const [submissions, ticketOrders, festDonations] = await Promise.all([
        prisma.submission.findMany({ where: { festivalId: fid, totalPaid: { gt: 0 } }, select: { id: true, submittedAt: true, totalPaid: true } }),
        prisma.ticketOrder.findMany({ where: { festivalId: fid, status: { not: "Refunded" } }, select: { id: true, createdAt: true, total: true } }),
        prisma.donation.findMany({ where: { festivalId: fid, status: { not: "Refunded" } }, select: { id: true, createdAt: true, amount: true } }),
      ]);

      const items: PayoutRefItem[] = [
        ...submissions.map((s) => ({ id: `sub_${s.id}`, date: s.submittedAt, amount: Number(s.totalPaid) })),
        ...ticketOrders.map((o) => ({ id: `tkt_${o.id}`, date: o.createdAt, amount: Number(o.total) })),
        ...festDonations.map((d) => ({ id: `don_${d.id}`, date: d.createdAt, amount: Number(d.amount) })),
      ];
      const refs = computePayoutReferences(items);
      for (const d of festDonations) {
        const ref = refs.get(`don_${d.id}`);
        if (ref) payoutRefByDonationId.set(d.id, ref);
      }
    }),
  );

  const data = donations.map((d) => {
    const ref = payoutRefByDonationId.get(d.id) ?? { status: "Pending" as const, period: null };
    return {
      id: d.id,
      bookingRef: d.bookingRef,
      donor: d.donor ? { id: d.donor.id, name: d.donor.name, email: d.donor.email } : null,
      donorName: d.donorName,
      donorEmail: d.donorEmail,
      message: d.message,
      amount: Number(d.amount),
      currency: d.currency,
      paidVia: d.paidVia,
      status: d.status,
      festival: { id: d.festival.id, name: d.festival.name, slug: d.festival.slug, organizerName: d.festival.organizer.name },
      payoutStatus: ref.status,
      payoutReference: ref.period,
      createdAt: d.createdAt,
    };
  });

  return NextResponse.json({
    data: {
      donations: data,
      truncated: totalCount > MAX_ROWS,
      totals: { totalCount, totalAmount: Number(totalAmountAgg._sum.amount ?? 0) },
      festivalOptions,
    },
  });
}
