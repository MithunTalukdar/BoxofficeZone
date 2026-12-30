import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";

// Backs the organizer sidebar's "Download Approvals" badge: how many creator
// responses (approved / denied / revoked) the organizer hasn't looked at yet.
export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "view");
  if (error) return error;

  const count = await prisma.downloadRequest.count({
    where: {
      organizerId,
      organizerSeenAt: null,
      status: { in: ["Approved", "Denied", "Revoked"] },
      submission: { submissionStatus: { not: "Withdrawn" } },
    },
  });
  return NextResponse.json({ data: { count } });
}
