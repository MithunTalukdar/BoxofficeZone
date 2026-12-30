import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { getPlatformSettings } from "@/lib/platform-settings";
import { normalizePlanTier, resolveTicketFeePct } from "@/lib/server/ticket-fee";

// GET: without ?q, the organizers that currently have a custom ticket fee.
// With ?q=<name/email>, organizer accounts matching the search (so an admin
// can find someone to add an override for). Each row carries the tier
// default and the effective rate so the UI can show the full picture.
export async function GET(request: Request) {
  const { error } = await requireChannelPermission("ticket-fees", "view");
  if (error) return error;

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  const settings = await getPlatformSettings(prisma);
  const proPct = Number(settings.ticketFeeProPct);
  const premiumPct = Number(settings.ticketFeePremiumPct);

  const users = await prisma.user.findMany({
    where: {
      hasOrganizerAccount: true,
      ...(q
        ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] }
        : { organizerTicketFeePct: { not: null } }),
    },
    select: { id: true, name: true, email: true, organizerMembership: true, organizerTicketFeePct: true },
    orderBy: q ? { name: "asc" } : { updatedAt: "desc" },
    take: q ? 20 : 200,
  });

  return NextResponse.json({
    data: users.map((u) => {
      const tier = normalizePlanTier(u.organizerMembership);
      const overridePct = u.organizerTicketFeePct != null ? Number(u.organizerTicketFeePct) : null;
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        tier,
        overridePct,
        tierDefaultPct: tier === "free" ? 0 : tier === "premium" ? premiumPct : proPct,
        effectivePct: resolveTicketFeePct({ tier, organizerOverridePct: overridePct, proPct, premiumPct }),
      };
    }),
  });
}

const putSchema = z.object({
  userId: z.string().min(1),
  // null clears the override (falls back to the plan-tier default).
  pct: z.number().min(0).max(100).refine(value => Number(value.toFixed(2)) === value).nullable(),
});

export async function PUT(request: Request) {
  const { session, error } = await requireChannelPermission("ticket-fees", "edit");
  if (error) return error;

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Enter a percentage from 0 to 100 with up to two decimal places, or clear it.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const reqMeta = requestMeta(await headers());
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${parsed.data.userId} FOR UPDATE`;
    const target = await tx.user.findUnique({
      where: { id: parsed.data.userId },
      select: { id: true, name: true, email: true, hasOrganizerAccount: true, organizerTicketFeePct: true },
    });
    if (!target || !target.hasOrganizerAccount) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "That organizer account was not found." } }, { status: 404 });
    }

    await tx.user.update({ where: { id: target.id }, data: { organizerTicketFeePct: parsed.data.pct } });

    const wasPct = target.organizerTicketFeePct != null ? Number(target.organizerTicketFeePct) : null;
    await logActivity(tx, {
      action: "admin.finance_organizer_fee_override",
      actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
      entityType: "User",
      entityId: target.id,
      summary:
        parsed.data.pct == null
          ? `Admin cleared the custom BoxOfficeZone ticket fee for ${target.name} (${target.email}) — back to the plan default.`
          : `Admin set a custom BoxOfficeZone ticket fee of ${parsed.data.pct}% for ${target.name} (${target.email})${wasPct != null ? ` (was ${wasPct}%)` : ""}.`,
      metadata: { fee: "ticket", before: wasPct, after: parsed.data.pct },
      request: reqMeta,
    });

    return NextResponse.json({ data: { userId: target.id, overridePct: parsed.data.pct } });
  });
}
