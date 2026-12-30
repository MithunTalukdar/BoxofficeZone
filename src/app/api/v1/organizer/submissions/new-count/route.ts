import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";

// Backs the organizer sidebar's "My Submissions" badge — a live count of
// this organizer's submissions still sitting at the "Under Review" selection
// status (excluding archived ones, which are hidden from the main list by
// default), not an "unread since last visit" count.
export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "view");
  if (error) return error;

  const count = await prisma.submission.count({
    where: {
      organizerId,
      selectionStatus: "Under Review",
      isArchived: false,
    },
  });

  return NextResponse.json({ data: { count } });
}
