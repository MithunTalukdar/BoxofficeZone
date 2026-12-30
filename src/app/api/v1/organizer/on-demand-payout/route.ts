import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { getOrganizerAvailableBalance, OrganizerTransactionRateUnavailableError } from "@/lib/server/organizer-transactions";
import { getOnDemandPayoutConfig, computeOnDemandFee } from "@/lib/server/on-demand-payout";
import { ensurePayoutSettings } from "@/lib/server/payout-settings";
import { createNotification } from "@/lib/notifications";
import { formatMoney } from "@/lib/currency";

export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const requests = await prisma.organizerPayoutRequest.findMany({
    where: { organizerId: session!.user.id },
    orderBy: { requestedAt: "desc" },
  });
  return NextResponse.json({ data: requests });
}

const bodySchema = z.object({ amount: z.number().positive() });

export async function POST(request: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;
  const organizerId = session!.user.id;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Enter a valid withdrawal amount.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const { amount } = parsed.data;

  // Can't request a payout with nowhere to send it — never trust
  // client-only gating on a money route.
  const payoutSettings = await ensurePayoutSettings(organizerId);
  if (!payoutSettings.method) {
    return NextResponse.json(
      { error: { code: "NO_PAYOUT_METHOD", message: "Set up your payout method before requesting a payout." } },
      { status: 409 },
    );
  }

  // Never trust a client-supplied balance — recompute server-side from the
  // organizer's real transaction ledger before allowing the withdrawal.
  let availableBalance: number;
  try {
    ({ availableBalance } = await getOrganizerAvailableBalance(organizerId));
  } catch (err) {
    if (err instanceof OrganizerTransactionRateUnavailableError) {
      return NextResponse.json(
        { error: { code: err.code, message: "Exchange rates are temporarily unavailable. Please try again shortly." } },
        { status: 503, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    throw err;
  }
  if (amount > availableBalance) {
    return NextResponse.json(
      { error: { code: "INSUFFICIENT_BALANCE", message: `Requested amount exceeds your available balance of $${availableBalance.toFixed(2)}.` } },
      { status: 409 },
    );
  }

  const config = await getOnDemandPayoutConfig(prisma);
  const feeAmount = computeOnDemandFee(amount, config);
  const netAmount = Math.round((amount - feeAmount) * 100) / 100;
  // Snapshot the *effective* rate at request time — 0 when the admin has
  // on-demand payouts switched off, so a later re-enable never rewrites
  // what this specific request actually charged.
  const effectiveFeePct = config.enabled ? config.feePct : 0;

  const payoutRequest = await prisma.organizerPayoutRequest.create({
    data: { organizerId, amount, feePct: effectiveFeePct, feeAmount, netAmount },
  });

  // The actual admin-managed settlement record — nothing is claimed yet
  // (no TicketOrder/Submission/Donation rows are locked) until an admin
  // approves it, see POST /api/v1/admin/payouts/[id] (action: "approve").
  await prisma.payout.create({
    data: {
      organizerId,
      type: "on_demand",
      periodLabel: payoutRequest.id,
      grossAmount: amount,
      feePct: effectiveFeePct,
      feeAmount,
      netAmount,
      method: payoutSettings.method,
      sourceRequestId: payoutRequest.id,
    },
  });

  await logActivity(prisma, {
    action: "payout.request",
    actor: { id: organizerId, role: "organizer", name: session!.user.name, email: session!.user.email },
    entityType: "OrganizerPayoutRequest",
    entityId: payoutRequest.id,
    summary: `${session!.user.name} requested an on-demand payout of ${formatMoney(amount, "USD")} (net ${formatMoney(netAmount, "USD")}, ${payoutSettings.method}).`,
    metadata: { amount, feePct: effectiveFeePct, feeAmount, netAmount, method: payoutSettings.method },
    request: requestMeta(await headers()),
  }).catch((err) => console.error("Failed to log payout.request:", err));

  await createNotification(prisma, {
    userId: organizerId,
    source: "System",
    title: "Payout Requested",
    body: `Your payout request for ${formatMoney(netAmount, "USD")} is now pending admin review.`,
    audience: "organizer",
  });

  return NextResponse.json({ data: payoutRequest });
}
