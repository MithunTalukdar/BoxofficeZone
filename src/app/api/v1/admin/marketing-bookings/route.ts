import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Admin's "notified" queue for marketing bookings — mirrors
// AdminVerificationsPanel's queue pattern (see reviewQueueShared.tsx):
// there's no separate push-notification model, a pending row here *is* the
// notification, categorized by requester role so Creator and Organizer
// requests get reviewed (and priced/approved) independently.
export async function GET(req: Request) {
  const { error } = await requireChannelPermission("marketing-requests", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role");
  const status = searchParams.get("status");

  const bookings = await prisma.marketingBooking.findMany({
    where: {
      ...(role === "creator" || role === "organizer" ? { role } : {}),
      ...(status ? { status } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      service: { select: { id: true, title: true, category: true } },
      user: { select: { id: true, name: true, email: true, image: true } },
      festival: { select: { id: true, slug: true, name: true, logo: true } },
      project: { select: { id: true, slug: true, title: true, coverImage: true } },
      // ids + names only — the data URLs are fetched per-file via the asset route.
      assets: { select: { id: true, filename: true }, orderBy: { createdAt: "asc" } },
    },
    take: 300,
  });

  return NextResponse.json({ data: bookings });
}
