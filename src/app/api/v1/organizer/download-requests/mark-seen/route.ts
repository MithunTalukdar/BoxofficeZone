import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";

// Called when the organizer opens Download Approvals: every creator response
// so far counts as seen, which clears the sidebar badge.
export async function POST() {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "manage");
  if (error) return error;

  const result = await prisma.downloadRequest.updateMany({
    where: { organizerId, organizerSeenAt: null, status: { in: ["Approved", "Denied", "Revoked"] } },
    data: { organizerSeenAt: new Date() },
  });
  return NextResponse.json({ data: { updated: result.count } });
}
