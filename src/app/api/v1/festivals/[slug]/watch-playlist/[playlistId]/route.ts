import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";
import { signBunnyEmbed } from "@/lib/bunny";

const bodySchema = z.object({ accessToken: z.string().min(1).optional() });

// The only place a screening's player URLs are handed out. The watch page
// itself carries no video ids, so a viewer gets these only after the same
// checks the page shows them: not suspended, live (or the organizer's own
// preview), and holding a valid ticket's access token.
export async function POST(req: Request, { params }: { params: Promise<{ slug: string; playlistId: string }> }) {
  const { slug, playlistId } = await params;

  const festival = await prisma.festival.findFirst({ where: { slug }, select: { id: true, organizerId: true } });
  const playlist = festival
    ? await prisma.screeningPlaylist.findFirst({
        where: { id: playlistId, festivalId: festival.id },
        include: { items: { where: { uploadStatus: "ready" }, orderBy: { sortOrder: "asc" } }, schedules: true },
      })
    : null;
  if (!festival || !playlist) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Screening not found." } }, { status: 404 });
  }
  if (playlist.status === "suspended") {
    return NextResponse.json({ error: { code: "SUSPENDED", message: "This screening is currently unavailable." } }, { status: 403 });
  }

  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const isOrganizerPreview = !!session?.user && session.user.id === festival.organizerId;

  if (!isOrganizerPreview) {
    const body = bodySchema.safeParse(await req.json().catch(() => null));
    const accessToken = body.success ? body.data.accessToken : undefined;
    const order = accessToken
      ? await prisma.ticketOrder.findFirst({
          where: { festivalId: festival.id, screeningAccessToken: accessToken, status: "Confirmed" },
          select: { id: true },
        })
      : null;
    if (!order) {
      return NextResponse.json({ error: { code: "INVALID_TOKEN", message: "Access expired. Please re-enter your booking reference." } }, { status: 401 });
    }

    const now = new Date();
    if (!playlist.schedules.some((s) => s.status === "Sent" || s.scheduledAt <= now)) {
      return NextResponse.json({ error: { code: "NOT_LIVE", message: "This screening hasn't started yet." } }, { status: 403 });
    }
  }

  const items = playlist.items
    .filter((v) => v.bunnyVideoId)
    .map((v) => ({ id: v.id, title: v.title, embedUrl: signBunnyEmbed(v.bunnyVideoId!) }));

  return NextResponse.json({ data: { items } }, { headers: { "Cache-Control": "private, no-store" } });
}
