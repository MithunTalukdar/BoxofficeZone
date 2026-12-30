import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";

// The organizer festival's cover image + logo, for the Email Setup previews.
// Kept apart from /festival-identity (loaded on every dashboard page) because
// the cover image can be large.
export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("results", "view");
  if (error) return error;

  const festival = await prisma.festival.findFirst({
    where: { organizerId: organizerId! },
    orderBy: { createdAt: "asc" },
    select: { name: true, eventStartDate: true, logo: true, coverImage: true },
  });

  return NextResponse.json({
    data: { name: festival?.name?.trim() || null, year: festival?.eventStartDate?.getFullYear() ?? null, logo: festival?.logo || null, coverImage: festival?.coverImage || null },
  }, { headers: { "Cache-Control": "private, no-store" } });
}
