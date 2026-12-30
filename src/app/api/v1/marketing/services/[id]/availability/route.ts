import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { computeEndDate, checkAvailability, type BookingUnit } from "@/lib/server/marketing-availability";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const unit = searchParams.get("unit") as BookingUnit | null;
  const date = searchParams.get("date");

  if (unit !== "day" && unit !== "week" && unit !== "month") {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "unit must be day, week, or month." } }, { status: 400 });
  }
  const start = date ? new Date(date) : null;
  if (!start || isNaN(start.getTime())) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "date is required (YYYY-MM-DD)." } }, { status: 400 });
  }

  const service = await prisma.marketingService.findUnique({ where: { id }, select: { slotsPerUnit: true, isActive: true, units: true } });
  if (!service || !service.isActive) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Service not found." } }, { status: 404 });
  }
  if (!service.units.includes(unit)) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "This service doesn't offer that unit." } }, { status: 400 });
  }

  const end = computeEndDate(start, unit);
  const { available, remaining } = await checkAvailability(id, service.slotsPerUnit, start, end);

  return NextResponse.json({ data: { available, remaining, startDate: start.toISOString(), endDate: end.toISOString() } });
}
