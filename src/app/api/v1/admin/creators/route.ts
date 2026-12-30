import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("creators", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const suspendedOnly = searchParams.get("suspended") === "true";
  const verifiedOnly = searchParams.get("verified") === "true";

  const creators = await prisma.user.findMany({
    where: {
      creatorProfile: {
        isNot: null,
        ...(verifiedOnly ? { is: { isVerified: true } } : {}),
      },
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { creatorProfile: { username: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
      ...(suspendedOnly ? { suspended: true } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      creatorMembership: true,
      hasOrganizerAccount: true,
      suspended: true,
      createdAt: true,
      creatorProfile: {
        select: {
          username: true,
          designation: true,
          city: true,
          country: true,
          profileImage: true,
          isVerified: true,
        },
      },
      _count: {
        select: {
          projects: true,
          submissionsAsCreator: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({
    data: creators.map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      image: c.image,
      creatorMembership: c.creatorMembership,
      hasOrganizerAccount: c.hasOrganizerAccount,
      suspended: c.suspended,
      createdAt: c.createdAt,
      username: c.creatorProfile?.username ?? null,
      designation: c.creatorProfile?.designation ?? null,
      city: c.creatorProfile?.city ?? null,
      country: c.creatorProfile?.country ?? null,
      profileImage: c.creatorProfile?.profileImage ?? null,
      isVerified: c.creatorProfile?.isVerified ?? false,
      projectCount: c._count.projects,
      submissionCount: c._count.submissionsAsCreator,
    })),
  });
}
