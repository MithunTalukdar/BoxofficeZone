import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { canTransitionWorkshopStatus } from "@/lib/workshops/constants";
import { adminWorkshopActionSchema } from "@/lib/workshops/validation";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("workshops", "view");
  if (error) return error;

  const url = new URL(req.url);
  const status = url.searchParams.get("status")?.trim();

  const [workshops, providers] = await Promise.all([
    prisma.workshop.findMany({
      where: status && status !== "all" ? { status } : {},
      include: {
        provider: {
          select: {
            id: true,
            displayName: true,
            contactEmail: true,
            verificationStatus: true,
            payoutMethod: true,
          },
        },
        _count: { select: { bookings: true, attendees: true, certificates: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
    }),
    prisma.workshopProvider.findMany({
      orderBy: { updatedAt: "desc" },
      take: 100,
      select: {
        id: true,
        userId: true,
        displayName: true,
        providerType: true,
        designation: true,
        contactEmail: true,
        payoutMethod: true,
        verificationStatus: true,
        verificationNote: true,
        createdAt: true,
        _count: { select: { workshops: true } },
      },
    }),
  ]);

  return NextResponse.json(
    {
      data: {
        workshops: workshops.map((w) => ({
          id: w.id,
          slug: w.slug,
          title: w.title,
          category: w.category,
          formatType: w.formatType,
          mode: w.mode,
          targetAudience: w.targetAudience,
          status: w.status,
          paidCommissionPct: Number(w.paidCommissionPct),
          adminNote: w.adminNote,
          startAt: w.startAt?.toISOString() ?? null,
          updatedAt: w.updatedAt.toISOString(),
          provider: w.provider,
          counts: w._count,
        })),
        providers: providers.map((p) => ({
          ...p,
          createdAt: p.createdAt.toISOString(),
        })),
      },
    },
    { headers: NO_STORE }
  );
}

export async function PATCH(req: Request) {
  const { session, error } = await requireChannelPermission("workshops", "edit");
  if (error) return error;

  const parsed = adminWorkshopActionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message || "Invalid admin action." } },
      { status: 400, headers: NO_STORE }
    );
  }
  const d = parsed.data;
  const adminId = session!.user.id;

  if (d.kind === "provider_verification") {
    const updated = await prisma.workshopProvider.update({
      where: { id: d.providerId },
      data: {
        verificationStatus: d.verificationStatus,
        verificationNote: d.verificationNote ?? null,
        verifiedById: adminId,
        verifiedAt: d.verificationStatus === "verified" ? new Date() : null,
      },
    });
    return NextResponse.json({ data: { provider: updated } }, { headers: NO_STORE });
  }

  const ws = await prisma.workshop.findUnique({ where: { id: d.workshopId } });
  if (!ws) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop not found." } }, { status: 404, headers: NO_STORE });
  if (d.nextStatus !== ws.status && !canTransitionWorkshopStatus(ws.status, d.nextStatus, "admin")) {
    return NextResponse.json(
      { error: { code: "INVALID_TRANSITION", message: `Cannot transition workshop from ${ws.status} to ${d.nextStatus}.` } },
      { status: 409, headers: NO_STORE }
    );
  }

  const updated = await prisma.workshop.update({
    where: { id: ws.id },
    data: {
      status: d.nextStatus,
      adminNote: d.adminNote !== undefined ? d.adminNote : ws.adminNote,
      reviewedById: adminId,
      reviewedAt: new Date(),
      ...(d.nextStatus === "published" && !ws.publishedAt ? { publishedAt: new Date() } : {}),
      ...(d.paidCommissionPct !== undefined ? { paidCommissionPct: d.paidCommissionPct } : {}),
    },
  });
  return NextResponse.json({ data: { workshop: updated } }, { headers: NO_STORE });
}
