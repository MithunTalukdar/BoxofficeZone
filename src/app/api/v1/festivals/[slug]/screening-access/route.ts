import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { randomBytes } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { festivalDirectLinkOr } from "@/lib/server/public-festivals";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { screenForBooking, type ExternalLink } from "@/lib/server/external-screening";

const bodySchema = z.union([
  z.object({ bookingRef: z.string().min(1) }),
  z.object({ accessToken: z.string().min(1) }),
]);

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const festival = await prisma.festival.findFirst({
    where: { slug, OR: festivalDirectLinkOr() },
    select: { id: true, isOnline:true, streamingPlatform:true, externalStreamLinks:true, eventDates:{orderBy:{sortOrder:"asc"},select:{date:true,timingFrom:true}} },
  });
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
  }

  const getScreening = async (token:string)=>{
    if (!festival.isOnline || festival.streamingPlatform!=="external" || !Array.isArray(festival.externalStreamLinks)) return undefined;
    const ticket=await prisma.ticketOrder.findFirst({where:{festivalId:festival.id,screeningAccessToken:token,status:"Confirmed"},
      select:{eventDate:true,eventTime:true,ticketType:{select:{date:true,time:true}}}});
    if(!ticket) return undefined;
    const link=screenForBooking(festival.externalStreamLinks as unknown as ExternalLink[],festival.eventDates,
      ticket.eventDate??ticket.ticketType.date,ticket.eventTime??ticket.ticketType.time,new Date());
    if(link) return {provider:link.provider,url:link.url,instructions:link.instructions,expires:link.expires};
  };
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request." } }, { status: 400 });
  }

  // Reopen path: the browser already holds a token issued by a prior
  // successful verification — confirm it's still valid and the ticket is still Confirmed.
  if ("accessToken" in parsed.data) {
    const order = await prisma.ticketOrder.findFirst({
      where: { festivalId: festival.id, screeningAccessToken: parsed.data.accessToken, status: "Confirmed" },
      select: { screeningAccessToken: true },
    });
    if (!order) {
      return NextResponse.json({ error: { code: "INVALID_TOKEN", message: "Access expired. Please re-enter your booking reference." } }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
    }
    return NextResponse.json({ data: { accessToken: order.screeningAccessToken, screening:await getScreening(parsed.data.accessToken) } }, { headers: { "Cache-Control": "private, no-store" } });
  }

  // First-entry path: the booking reference is one-time-use.
  const bookingRef = parsed.data.bookingRef.trim().toUpperCase();
  const order = await prisma.ticketOrder.findFirst({ where: { bookingRef } });

  if (!order || order.festivalId !== festival.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "We couldn't find a ticket with that booking reference." } }, { status: 404 });
  }
  if (order.status !== "Confirmed") {
    return NextResponse.json({ error: { code: "INVALID_TICKET", message: "This ticket isn't valid for entry." } }, { status: 403 });
  }
  if (order.screeningAccessToken) {
    return NextResponse.json(
      { error: { code: "ALREADY_USED", message: "This booking reference has already been used to verify access on another device." } },
      { status: 409 },
    );
  }

  const accessToken = randomBytes(24).toString("hex");
  const { count } = await prisma.ticketOrder.updateMany({
    where: { id: order.id, status: "Confirmed", screeningAccessToken: null },
    data: { screeningAccessToken: accessToken, screeningVerifiedAt: new Date() },
  });
  if (count === 0) {
    return NextResponse.json(
      { error: { code: "ALREADY_USED", message: "This booking reference has already been used to verify access on another device." } },
      { status: 409, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  await logActivity(prisma, {
    action: "hosting.screening_access_verified",
    actor: { id: null, role: "user", name: order.buyerName, email: order.buyerEmail },
    entityType: "TicketOrder",
    entityId: order.id,
    summary: `${order.buyerName} verified screening access for booking ${bookingRef}.`,
    metadata: { festivalId: festival.id, bookingRef },
    request: requestMeta(await headers()),
  });

  return NextResponse.json({ data: { accessToken,screening:await getScreening(accessToken) } }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}
