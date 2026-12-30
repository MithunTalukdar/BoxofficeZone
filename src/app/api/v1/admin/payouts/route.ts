import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("payouts", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type"); // "monthly" | "festival_end" | "on_demand"
  const status = searchParams.get("status"); // "Pending" | "Approved" | "Paid" | "Rejected"
  const organizerId = searchParams.get("organizerId");

  const payouts = await prisma.payout.findMany({
    where: {
      ...(type ? { type } : {}),
      ...(status ? { status } : {}),
      ...(organizerId ? { organizerId } : {}),
    },
    include: {
      organizer: { select: { id: true, name: true, email: true } },
      festival: { select: { id: true, name: true } },
      _count: { select: { ticketOrders: true, submissions: true, donations: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: payouts });
}
