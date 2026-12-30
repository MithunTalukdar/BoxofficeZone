import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { PLAN_PRICING } from "@/lib/membership";
import {
  getMembershipPricing,
  getMembershipPricingWithMeta,
  resetMembershipPrice,
  setMembershipPrice,
} from "@/lib/server/pricing";

const putSchema = z.object({
  role: z.enum(["creator", "organizer"]),
  planId: z.enum(["pro", "premium"]),
  monthly: z.number().finite().min(0).max(100_000),
  annual: z.number().finite().min(0).max(100_000),
});

const resetSchema = z.object({
  role: z.enum(["creator", "organizer"]),
  planId: z.enum(["pro", "premium"]),
});

export async function GET() {
  const { error } = await requireChannelPermission("pricing", "view");
  if (error) return error;

  const [creator, organizer] = await Promise.all([
    getMembershipPricingWithMeta("creator"),
    getMembershipPricingWithMeta("organizer"),
  ]);
  return NextResponse.json(
    {
      data: {
        creator: creator.prices,
        organizer: organizer.prices,
        customized: { creator: creator.customized, organizer: organizer.customized },
        builtInDefaults: PLAN_PRICING,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function PUT(request: Request) {
  const { session, error } = await requireChannelPermission("pricing", "edit");
  if (error) return error;

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid pricing payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const { role, planId, monthly, annual } = parsed.data;
  const before = (await getMembershipPricing(role))[planId];
  await setMembershipPrice(role, planId, monthly, annual);
  await logActivity(prisma, {
    action: "admin.pricing_membership_update",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "MembershipPricing",
    entityId: `${role}:${planId}`,
    summary: `Admin set ${role} ${planId} pricing to $${monthly.toFixed(2)}/mo · $${annual.toFixed(2)}/mo annual (was $${before.monthly.toFixed(2)} · $${before.annual.toFixed(2)}).`,
    metadata: { role, planId, before, after: { monthly, annual } },
    request: requestMeta(await headers()),
  });

  const updated = await getMembershipPricingWithMeta(role);
  return NextResponse.json({ data: updated.prices, customized: updated.customized });
}

export async function DELETE(request: Request) {
  const { session, error } = await requireChannelPermission("pricing", "delete");
  if (error) return error;

  const parsed = resetSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid reset payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const { role, planId } = parsed.data;
  const before = (await getMembershipPricing(role))[planId];
  await resetMembershipPrice(role, planId);
  const after = PLAN_PRICING[planId];
  await logActivity(prisma, {
    action: "admin.pricing_membership_reset",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "MembershipPricing",
    entityId: `${role}:${planId}`,
    summary: `Admin reset ${role} ${planId} pricing to built-in default $${after.monthly.toFixed(2)}/mo · $${after.annual.toFixed(2)}/mo annual (was $${before.monthly.toFixed(2)} · $${before.annual.toFixed(2)}).`,
    metadata: { role, planId, before, after },
    request: requestMeta(await headers()),
  });

  const updated = await getMembershipPricingWithMeta(role);
  return NextResponse.json({ data: updated.prices, customized: updated.customized });
}
