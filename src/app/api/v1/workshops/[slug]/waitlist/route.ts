import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { waitlistSchema } from "@/lib/workshops/validation";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function POST(req: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const workshop = await prisma.workshop.findUnique({ where: { slug }, select: { id: true } });
  if (!workshop) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop not found." } }, { status: 404, headers: NO_STORE });
  }
  const parsed = waitlistSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message || "Invalid waitlist entry." } },
      { status: 400, headers: NO_STORE }
    );
  }
  const d = parsed.data;
  const entry = await prisma.workshopWaitlist.upsert({
    where: { workshopId_email: { workshopId: workshop.id, email: d.email.toLowerCase() } },
    create: {
      workshopId: workshop.id,
      ticketTypeId: d.ticketTypeId ?? null,
      fullName: d.fullName,
      email: d.email.toLowerCase(),
      seatsWanted: d.seatsWanted,
    },
    update: { fullName: d.fullName, seatsWanted: d.seatsWanted, ticketTypeId: d.ticketTypeId ?? null },
  });
  return NextResponse.json({ data: { id: entry.id, joined: true } }, { status: 201, headers: NO_STORE });
}
