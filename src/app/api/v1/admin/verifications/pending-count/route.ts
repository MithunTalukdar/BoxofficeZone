import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Backs the admin sidebar's "Verifications" badge — sums pending requests
// across all four queues shown in AdminVerificationsPanel (creator identity,
// organizer identity, venue, accreditation).
export async function GET() {
  const { error } = await requireChannelPermission("verifications", "view");
  if (error) return error;

  const [creator, organizer, venue, accreditation] = await Promise.all([
    prisma.creatorVerificationRequest.count({ where: { status: "pending" } }),
    prisma.organizerVerificationRequest.count({ where: { status: "pending" } }),
    prisma.festivalVenueVerification.count({ where: { status: "pending" } }),
    prisma.festivalAccreditationVerification.count({ where: { status: "pending" } }),
  ]);

  return NextResponse.json({ data: { creator, organizer, venue, accreditation, total: creator + organizer + venue + accreditation } });
}
