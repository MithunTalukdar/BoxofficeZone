import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth, prisma } from "@/lib/auth";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  const user = session.user as typeof session.user & { role?: string; hasOrganizerAccount?: boolean };
  const isCreator = user.role === "creator";
  const isOrganizer = !!user.hasOrganizerAccount;

  const now = new Date();
  const announcements = await prisma.announcement.findMany({
    where: {
      disabled: false,
      startAt: { lte: now },
      OR: [{ endAt: null }, { endAt: { gte: now } }],
      audience: { in: ["all", ...(isCreator ? ["creators"] : []), ...(isOrganizer ? ["organizers"] : [])] },
    },
    orderBy: { startAt: "desc" },
    take: 10,
  });

  return NextResponse.json({
    data: announcements.map(a => ({
      id: `announcement-${a.id}`,
      from: a.source,
      text: a.message,
      link: a.link,
    })),
  });
}
