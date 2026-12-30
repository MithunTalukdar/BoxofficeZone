import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

// The creator's own design service requests — DesignServiceRequest has no
// price field (these are free intake requests, not paid transactions), so
// this is request status/history only, not a financial ledger.
export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("marketing", "view");
  if (error) return error;

  const requests = await prisma.designServiceRequest.findMany({
    where: { requesterId: creatorId!, requesterRole: "creator" },
    select: { id: true, createdAt: true, serviceTitle: true, designName: true, status: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    data: requests.map((r) => ({
      id: r.id,
      date: r.createdAt.toISOString().slice(0, 10),
      serviceTitle: r.serviceTitle,
      designName: r.designName,
      status: r.status,
    })),
  });
}
