import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { getProtectionFeeConfig, setProtectionFeeConfig, PROTECTION_FEE_DEFAULTS, getRefundCutoffConfig, setRefundCutoffConfig, REFUND_CUTOFF_DEFAULTS, getProtectionPerkConfig, setProtectionPerkConfig, PROTECTION_PERK_DEFAULTS } from "@/lib/server/protection-fee";

const putSchema = z.object({
  ticketProtectionPct: z.number().min(0).max(100),
  submissionProtectionPct: z.number().min(0).max(100),
});

const putPerkSchema = z.object({
  submissionProtectionFreeForPro: z.boolean(),
  submissionProtectionFreeForPremium: z.boolean(),
});

const putCutoffSchema = z.object({
  ticketNonProtectedRefundPct: z.number().min(0).max(100),
  submissionNonProtectedRefundPct: z.number().min(0).max(100),
  ticketNonProtectedWindowHours: z.number().int().min(0).max(8760).optional(),
  ticketProtectedWindowDaysBeforeEvent: z.number().int().min(0).max(365).optional(),
  ticketNonProtectedProcessingFeePct: z.number().min(0).max(100).optional(),
});

export async function GET() {
  const { error } = await requireChannelPermission("protection-fees", "view");
  if (error) return error;

  const [config, cutoffs, perks] = await Promise.all([getProtectionFeeConfig(prisma), getRefundCutoffConfig(prisma), getProtectionPerkConfig(prisma)]);
  return NextResponse.json({
    data: { ...config, ...cutoffs, ...perks, builtInDefaults: PROTECTION_FEE_DEFAULTS, builtInCutoffDefaults: REFUND_CUTOFF_DEFAULTS, builtInPerkDefaults: PROTECTION_PERK_DEFAULTS },
  });
}

export async function PUT(request: Request) {
  const { session, error } = await requireChannelPermission("protection-fees", "edit");
  if (error) return error;

  const body = await request.json().catch(() => null);

  // The same panel edits two independent settings — the Protection add-on
  // PRICE (what a buyer/submitter pays for it) and the refund CUTOFF (what
  // an unprotected request gets back) — so the body carries whichever one
  // the admin just changed, keyed by its own field names.
  if (body && "submissionProtectionFreeForPremium" in body) {
    const parsed = putPerkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid plan perks.", details: parsed.error.issues } }, { status: 400 });
    }
    const before = await getProtectionPerkConfig(prisma);
    await setProtectionPerkConfig(prisma, parsed.data);
    await logActivity(prisma, {
      action: "admin.finance_protection_fee_update",
      actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
      entityType: "PlatformSetting",
      entityId: "singleton",
      summary: `Admin set free Submission Protection to Pro: ${parsed.data.submissionProtectionFreeForPro ? "on" : "off"} / Premium: ${parsed.data.submissionProtectionFreeForPremium ? "on" : "off"} (was ${before.submissionProtectionFreeForPro ? "on" : "off"} / ${before.submissionProtectionFreeForPremium ? "on" : "off"}).`,
      request: requestMeta(await headers()),
    });
    return NextResponse.json({ data: parsed.data });
  }

  if (body && "ticketNonProtectedRefundPct" in body) {
    const parsed = putCutoffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Enter valid percentages between 0 and 100.", details: parsed.error.issues } },
        { status: 400 },
      );
    }
    const before = await getRefundCutoffConfig(prisma);
    await setRefundCutoffConfig(prisma, parsed.data);
    const after = await getRefundCutoffConfig(prisma);
    await logActivity(prisma, {
      action: "admin.finance_refund_cutoff_update",
      actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
      entityType: "PlatformSetting",
      entityId: "singleton",
      summary: `Admin set refund cutoffs to Ticket ${after.ticketNonProtectedRefundPct}% (${after.ticketNonProtectedWindowHours}h window, ${after.ticketNonProtectedProcessingFeePct}% fee) / Protected ${after.ticketProtectedWindowDaysBeforeEvent}d before event / Submission ${after.submissionNonProtectedRefundPct}%.`,
      metadata: { before, after },
      request: requestMeta(await headers()),
    });
    return NextResponse.json({ data: after });
  }

  const parsed = putSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Enter valid percentages between 0 and 100.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const before = await getProtectionFeeConfig(prisma);
  await setProtectionFeeConfig(prisma, parsed.data);

  await logActivity(prisma, {
    action: "admin.finance_protection_fee_update",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "PlatformSetting",
    entityId: "singleton",
    summary: `Admin set the Protection fee to Ticket ${parsed.data.ticketProtectionPct}% / Submission ${parsed.data.submissionProtectionPct}% (was ${before.ticketProtectionPct}% / ${before.submissionProtectionPct}%).`,
    request: requestMeta(await headers()),
  });

  return NextResponse.json({ data: parsed.data });
}
