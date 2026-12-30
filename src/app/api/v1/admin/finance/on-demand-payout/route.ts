import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { getOnDemandPayoutConfig, setOnDemandPayoutConfig } from "@/lib/server/on-demand-payout";

// Deliberately its own route/config, independent of
// /api/v1/admin/finance/payment-processing — an organizer's on-demand
// withdrawal fee is a different setting from the per-transaction processor
// pass-through cost, so it gets its own enabled toggle that the other
// setting can never affect. Lives on the same Finance → Payment Processing
// admin page, as its own card.
const putSchema = z.object({
  enabled: z.boolean(),
  feePct: z.number().min(0).max(100),
});

export async function GET() {
  const { error } = await requireChannelPermission("payment-processing", "view");
  if (error) return error;
  return NextResponse.json({ data: await getOnDemandPayoutConfig(prisma) });
}

export async function PUT(request: Request) {
  const { session, error } = await requireChannelPermission("payment-processing", "edit");
  if (error) return error;

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Enter a valid on-demand payout fee between 0 and 100.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const before = await getOnDemandPayoutConfig(prisma);
  await setOnDemandPayoutConfig(prisma, parsed.data);

  const summary = !parsed.data.enabled
    ? `Admin turned the on-demand payout fee OFF — on-demand withdrawals are now free.`
    : !before.enabled
      ? `Admin turned the on-demand payout fee ON at ${parsed.data.feePct}%.`
      : `Admin set the on-demand payout fee to ${parsed.data.feePct}% (was ${before.feePct}%).`;
  await logActivity(prisma, {
    action: "admin.finance_on_demand_payout_update",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "PlatformSetting",
    entityId: "singleton",
    summary,
    request: requestMeta(await headers()),
  });

  return NextResponse.json({ data: parsed.data });
}
