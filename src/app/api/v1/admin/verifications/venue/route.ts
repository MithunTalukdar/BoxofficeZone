import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Review actions stay on the existing PATCH /api/v1/admin/festivals route
// (venueVerificationStatus / venueVerificationNote) — this endpoint only adds
// the queue listing that route never had.
export async function GET(req: Request) {
  const { error } = await requireChannelPermission("verifications", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const requests = await prisma.festivalVenueVerification.findMany({
    where: status ? { status } : {},
    orderBy: { submittedAt: "desc" },
    include: {
      festival: {
        select: {
          id: true,
          slug: true,
          name: true,
          logo: true,
          isVerified: true,
          organizer: { select: { id: true, name: true, email: true } },
        },
      },
    },
    take: 200,
  });

  return NextResponse.json({ data: requests });
}
