import { prisma } from "@/lib/auth";

export type BookingUnit = "day" | "week" | "month";

// Every unit sells the same underlying placement inventory — a week booking
// occupies the days inside it just as much as a day booking would — so
// availability always counts overlapping bookings across all units against
// one shared slotsPerUnit capacity, not per-unit pools.
export function computeEndDate(start: Date, unit: BookingUnit): Date {
  const end = new Date(start);
  if (unit === "day") end.setDate(end.getDate() + 1);
  else if (unit === "week") end.setDate(end.getDate() + 7);
  else end.setMonth(end.getMonth() + 1);
  return end;
}

// Bookings still pending or already approved hold the slot; rejected/
// cancelled ones free it back up.
const HOLDING_STATUSES = ["pending", "approved"];

export async function checkAvailability(serviceId: string, slotsPerUnit: number, start: Date, end: Date) {
  const overlapping = await prisma.marketingBooking.count({
    where: {
      serviceId,
      status: { in: HOLDING_STATUSES },
      startDate: { lt: end },
      endDate: { gt: start },
    },
  });
  return { available: overlapping < slotsPerUnit, remaining: Math.max(0, slotsPerUnit - overlapping) };
}
