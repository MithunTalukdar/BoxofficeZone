import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";

const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  const { organizerId, permissions, isOwner, error } = await requireOrganizerAccess("festivals", "none");
  if (error) return error;

  const canViewFestivals = permissions.festivals !== "none";
  const canViewFinance = permissions.finance !== "none";
  if (!canViewFestivals && !canViewFinance) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "You don't have permission to view festival archives." } },
      { status: 403, headers },
    );
  }

  const archives = await prisma.festivalArchive.findMany({
    where: { organizerId },
    orderBy: { archivedAt: "desc" },
    select: {
      id: true,
      name: true,
      editionLabel: true,
      festivalStartedAt: true,
      festivalEndedAt: true,
      archivedAt: true,
      ...(canViewFestivals ? {
        totalSubmissions: true,
        totalSelected: true,
        totalTicketOrders: true,
        totalTicketsSold: true,
        totalJudges: true,
      } : {}),
      ...(canViewFinance ? {
        currency: true,
        totalSubmissionRevenue: true,
        totalTicketRevenue: true,
        totalDonationCount: true,
        totalDonationAmount: true,
      } : {}),
      ...(isOwner ? {
        backupSizeBytes: true,
      } : {}),
    },
  });

  const data = archives.map((a) => ({
    ...a,
    canDownload: isOwner,
  }));

  return NextResponse.json(
    {
      data,
      access: { canViewFestivals, canViewFinance, canDownload: isOwner },
    },
    { headers },
  );
}
