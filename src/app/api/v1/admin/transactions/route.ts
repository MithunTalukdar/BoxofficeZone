import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { commissionRateFor } from "@/lib/admin-shared";

type Row = {
  id: string;
  type: "submission" | "ticket" | "donation";
  festivalId: string;
  festivalName: string;
  party: string;
  amount: number;
  currency: string;
  commission: number;
  createdAt: Date;
};

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("transactions", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const festivalId = searchParams.get("festivalId");

  const [submissions, tickets, donations] = await Promise.all([
    type && type !== "submission"
      ? []
      : prisma.submission.findMany({
          where: { ...(festivalId ? { festivalId } : {}) },
          select: {
            id: true,
            totalPaid: true,
            currency: true,
            submittedAt: true,
            festivalId: true,
            festival: { select: { name: true, commissionRate: true } },
            creator: { select: { name: true } },
          },
          orderBy: { submittedAt: "desc" },
          take: 300,
        }),
    type && type !== "ticket"
      ? []
      : prisma.ticketOrder.findMany({
          where: { ...(festivalId ? { festivalId } : {}) },
          select: {
            id: true,
            total: true,
            currency: true,
            createdAt: true,
            festivalId: true,
            festival: { select: { name: true } },
            buyerName: true,
          },
          orderBy: { createdAt: "desc" },
          take: 300,
        }),
    type && type !== "donation"
      ? []
      : prisma.donation.findMany({
          where: { ...(festivalId ? { festivalId } : {}) },
          select: {
            id: true,
            amount: true,
            currency: true,
            createdAt: true,
            festivalId: true,
            festival: { select: { name: true } },
            donorName: true,
          },
          orderBy: { createdAt: "desc" },
          take: 300,
        }),
  ]);

  const rows: Row[] = [
    ...submissions.map((s): Row => {
      const amount = Number(s.totalPaid);
      const rate = commissionRateFor(s.festival.commissionRate);
      return {
        id: s.id,
        type: "submission",
        festivalId: s.festivalId,
        festivalName: s.festival.name,
        party: s.creator.name,
        amount,
        currency: s.currency,
        commission: (amount * rate) / 100,
        createdAt: s.submittedAt,
      };
    }),
    ...tickets.map((t): Row => ({
      id: t.id,
      type: "ticket",
      festivalId: t.festivalId,
      festivalName: t.festival.name,
      party: t.buyerName,
      amount: Number(t.total),
      currency: t.currency,
      commission: 0,
      createdAt: t.createdAt,
    })),
    ...donations.map((d): Row => ({
      id: d.id,
      type: "donation",
      festivalId: d.festivalId,
      festivalName: d.festival.name,
      party: d.donorName ?? "Anonymous",
      amount: Number(d.amount),
      currency: d.currency,
      commission: 0,
      createdAt: d.createdAt,
    })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const totals = rows.reduce(
    (acc, r) => {
      acc.gross += r.amount;
      acc.commission += r.commission;
      return acc;
    },
    { gross: 0, commission: 0 },
  );

  return NextResponse.json({ data: { rows, totals } });
}
