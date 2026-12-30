import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Typeahead for the admin "Assign Storage" flow — any organizer account can be
// granted screening storage, whether or not they already run an online festival.
export async function GET(req: Request) {
  const { error } = await requireChannelPermission("video-storage", "view");
  if (error) return error;

  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ data: [] });

  const users = await prisma.user.findMany({
    where: {
      hasOrganizerAccount: true,
      OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }],
    },
    select: {
      id: true,
      name: true,
      email: true,
      streamingPlan: { select: { planId: true, storageGB: true, paidVia: true, adminNote: true } },
    },
    take: 15,
    orderBy: { name: "asc" },
  });

  return NextResponse.json({
    data: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      plan: u.streamingPlan
        ? {
            planId: u.streamingPlan.planId,
            storageGB: u.streamingPlan.storageGB,
            grantedByAdmin: u.streamingPlan.paidVia === "admin_grant",
            adminNote: u.streamingPlan.adminNote,
          }
        : null,
    })),
  });
}
