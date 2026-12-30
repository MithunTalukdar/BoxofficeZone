import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import {
  isAttendeeEligibleForCertificate,
} from "@/lib/workshops/constants";
import {
  generateWorkshopCertificateNumber,
  getSessionUser,
} from "@/lib/workshops/server";
import { issueCertificatesSchema } from "@/lib/workshops/validation";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET(_req: Request, context: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  const { slug } = await context.params;
  const ws = await prisma.workshop.findUnique({ where: { slug }, select: { id: true, organizerUserId: true } });
  if (!ws) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop not found." } }, { status: 404, headers: NO_STORE });
  if (ws.organizerUserId !== user.id && !user.isAdmin) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Access denied." } }, { status: 403, headers: NO_STORE });
  }
  const certs = await prisma.workshopCertificate.findMany({
    where: { workshopId: ws.id },
    orderBy: { issuedAt: "desc" },
  });
  return NextResponse.json(
    {
      data: certs.map((c) => ({
        ...c,
        issuedAt: c.issuedAt.toISOString(),
        revokedAt: c.revokedAt?.toISOString() ?? null,
      })),
    },
    { headers: NO_STORE }
  );
}

export async function POST(req: Request, context: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  const { slug } = await context.params;
  const ws = await prisma.workshop.findUnique({
    where: { slug },
    include: { provider: { select: { displayName: true } } },
  });
  if (!ws) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop not found." } }, { status: 404, headers: NO_STORE });
  if (ws.organizerUserId !== user.id && !user.isAdmin) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Access denied." } }, { status: 403, headers: NO_STORE });
  }
  const parsed = issueCertificatesSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid certificate request." } }, { status: 400, headers: NO_STORE });
  }

  const attendees = await prisma.workshopAttendee.findMany({
    where: {
      workshopId: ws.id,
      ...(parsed.data.attendeeIds?.length ? { id: { in: parsed.data.attendeeIds } } : {}),
    },
  });
  const existing = await prisma.workshopCertificate.findMany({
    where: { workshopId: ws.id },
    select: { attendeeId: true },
  });
  const issuedSet = new Set(existing.map((e) => e.attendeeId).filter(Boolean));
  const dateLabel = ws.startAt ? ws.startAt.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);

  const issued: Array<{ id: string; certificateNumber: string; participantName: string }> = [];
  for (const att of attendees) {
    if (issuedSet.has(att.id)) continue;
    const eligible =
      parsed.data.forceManual ||
      isAttendeeEligibleForCertificate(ws.certificateRule, ws.minAttendancePct, att);
    if (!eligible) continue;
    const cert = await prisma.workshopCertificate.create({
      data: {
        certificateNumber: generateWorkshopCertificateNumber(),
        workshopId: ws.id,
        bookingId: att.bookingId,
        attendeeId: att.id,
        participantName: att.fullName,
        participantEmail: att.email,
        workshopTitle: ws.title,
        providerName: ws.provider.displayName,
        workshopDateLabel: dateLabel,
        certificateType: ws.certificateType,
        authorizedSignature: ws.authorizedSignature ?? ws.provider.displayName,
      },
      select: { id: true, certificateNumber: true, participantName: true },
    });
    issued.push(cert);
  }

  return NextResponse.json({ data: { issuedCount: issued.length, issued } }, { status: 201, headers: NO_STORE });
}
