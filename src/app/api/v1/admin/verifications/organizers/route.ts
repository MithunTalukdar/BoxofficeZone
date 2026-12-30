import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("verifications", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const requests = await prisma.organizerVerificationRequest.findMany({
    where: status ? { status } : {},
    orderBy: { submittedAt: "desc" },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          organizerProfile: { select: { orgName: true, profileImage: true, isVerified: true } },
        },
      },
    },
    take: 200,
  });

  return NextResponse.json({ data: requests });
}
