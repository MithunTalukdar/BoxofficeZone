import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";

// Feeds the checkout calendar: every held (pending/approved) booking range
// overlapping [from, to] for this service, plus its slot capacity, so the
// calendar can compute per-day availability locally for whichever unit
// (day/week/month) the buyer has selected without a round trip per day.
const HOLDING_STATUSES = ["pending", "approved"];

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const fromDate = from ? new Date(from) : null;
  const toDate = to ? new Date(to) : null;
  if (!fromDate || isNaN(fromDate.getTime()) || !toDate || isNaN(toDate.getTime())) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "from and to (YYYY-MM-DD) are required." } }, { status: 400 });
  }

  const service = await prisma.marketingService.findUnique({ where: { id }, select: { slotsPerUnit: true, isActive: true } });
  if (!service || !service.isActive) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Service not found." } }, { status: 404 });
  }

  const ranges = await prisma.marketingBooking.findMany({
    where: { serviceId: id, status: { in: HOLDING_STATUSES }, startDate: { lt: toDate }, endDate: { gt: fromDate } },
    select: { startDate: true, endDate: true },
  });

  return NextResponse.json({ data: { slotsPerUnit: service.slotsPerUnit, ranges } });
}
