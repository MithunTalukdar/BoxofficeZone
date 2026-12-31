import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity-log";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { claimUnclaimedRevenue, linkClaimToPayout, PayoutRateUnavailableError, snapshotPayoutDestination } from "@/lib/server/payouts";
import { getPayoutMethodExtras } from "@/lib/server/payout-method-extras";

const bodySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("monthly"), periodLabel: z.string().regex(/^\d{4}-\d{2}$/) }),
  z.object({ type: z.literal("festival_end"), festivalId: z.string().min(1) }),
]);

// Generates Pending Payout batches for every eligible organizer (payout
// preference matches this type, a payout method is set, and there's
// unclaimed revenue to claim). Skips organizers who already have a Payout
// for this exact (organizerId, type, periodLabel) — the @@unique catches
// this too, but we check first so a re-run reports counts instead of
// erroring on the duplicate.
export async function POST(req: Request) {
  const { session, error } = await requireChannelPermission("payouts", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  let candidates: { organizerId: string; festivalId?: string }[];
  let periodLabel: string;

  if (b.type === "monthly") {
    const settings = await prisma.organizerPayoutSettings.findMany({
      where: { preference: "monthly", method: { not: null } },
    });
    candidates = settings.map((s) => ({ organizerId: s.userId }));
    periodLabel = b.periodLabel;
  } else {
    const festival = await prisma.festival.findUnique({ where: { id: b.festivalId }, select: { id: true, organizerId: true } });
    if (!festival) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
    }
    const settings = await prisma.organizerPayoutSettings.findUnique({ where: { userId: festival.organizerId } });
    candidates = settings?.preference === "festival_end" && settings.method
      ? [{ organizerId: festival.organizerId, festivalId: festival.id }]
      : [];
    periodLabel = festival.id;
  }

  let created = 0;
  let skippedExisting = 0;
  let skippedNothingToClaim = 0;

  for (const c of candidates) {
    const existing = await prisma.payout.findUnique({
      where: { organizerId_type_periodLabel: { organizerId: c.organizerId, type: b.type, periodLabel } },
    });
    if (existing) {
      skippedExisting++;
      continue;
    }

    let claim;
    try {
      claim = await claimUnclaimedRevenue(
        b.type === "monthly"
          ? { type: "monthly", organizerId: c.organizerId, periodLabel }
          : { type: "festival_end", organizerId: c.organizerId, festivalId: c.festivalId! },
      );
    } catch (err) {
      if (err instanceof PayoutRateUnavailableError) {
        return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: 503 });
      }
      throw err;
    }
    if (!claim) {
      skippedNothingToClaim++;
      continue;
    }

    const settings = await prisma.organizerPayoutSettings.findUniqueOrThrow({ where: { userId: c.organizerId } });
    const payout = await prisma.payout.create({
      data: {
        organizerId: c.organizerId,
        type: b.type,
        periodLabel,
        festivalId: c.festivalId,
        grossAmount: claim.claimedAmount,
        netAmount: claim.claimedAmount,
        method: settings.method,
        destinationSnapshot: snapshotPayoutDestination(settings, await getPayoutMethodExtras("organizer", c.organizerId)),
      },
    });
    await linkClaimToPayout(payout.id, claim);
    await logActivity(prisma, {
      action: "payout.generate",
      actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
      entityType: "Payout",
      entityId: payout.id,
      summary: `Admin generated a ${b.type} payout batch of $${claim.claimedAmount.toFixed(2)} (${periodLabel}).`,
      metadata: { organizerId: c.organizerId, type: b.type, periodLabel, festivalId: c.festivalId ?? null, grossAmount: claim.claimedAmount },
    }).catch((err) => console.error("Failed to log payout.generate:", err));
    created++;
  }

  return NextResponse.json({ data: { created, skippedExisting, skippedNothingToClaim } });
}
