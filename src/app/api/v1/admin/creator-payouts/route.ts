import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("creator-payouts", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type"); // "on_demand" | "auto"
  const status = searchParams.get("status"); // "Processing" | "Approved" | "Paid" | "Rejected"
  const creatorId = searchParams.get("creatorId");

  const requests = await prisma.creatorPayoutRequest.findMany({
    where: {
      ...(type ? { type } : {}),
      ...(status ? { status } : {}),
      ...(creatorId ? { creatorId } : {}),
    },
    include: {
      creator: { select: { id: true, name: true, email: true } },
    },
    orderBy: { requestedAt: "desc" },
  });

  return NextResponse.json({ data: requests });
}
