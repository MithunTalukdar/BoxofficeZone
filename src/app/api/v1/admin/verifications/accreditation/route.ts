import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("verifications", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const requests = await prisma.festivalAccreditationVerification.findMany({
    where: status ? { status } : {},
    orderBy: { submittedAt: "desc" },
    include: {
      proofs: { orderBy: { sortOrder: "asc" } },
      festival: {
        select: {
          id: true,
          slug: true,
          name: true,
          logo: true,
          isAccredited: true,
          organizer: { select: { id: true, name: true, email: true } },
        },
      },
    },
    take: 200,
  });

  return NextResponse.json({ data: requests });
}
