import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { STREAMING_PLANS } from "@/app/organizer-dashboard/components/orgStreamingPlanShared";
import {
  getStreamingPlanPricing,
  getStreamingPlanPricingWithMeta,
  resetStreamingPlanPricing,
  setStreamingPlanPricing,
} from "@/lib/server/pricing";

const putSchema = z.object({
  planId: z.enum(["basic", "standard", "premium"]),
  price: z.number().finite().min(0).max(100_000),
  storageGB: z.number().int().min(1).max(100_000),
});

const resetSchema = z.object({
  planId: z.enum(["basic", "standard", "premium"]),
});

export async function GET() {
  const { error } = await requireChannelPermission("pricing", "view");
  if (error) return error;

  const { plans, customized } = await getStreamingPlanPricingWithMeta();
  return NextResponse.json(
    { data: plans, customized, builtInDefaults: STREAMING_PLANS },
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

  const { planId, price, storageGB } = parsed.data;
  const before = (await getStreamingPlanPricing())[planId];
  await setStreamingPlanPricing(planId, price, storageGB);
  await logActivity(prisma, {
    action: "admin.pricing_streaming_update",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "StreamingPlanPricing",
    entityId: planId,
    summary: `Admin set streaming plan ${planId} to $${price.toFixed(2)} / ${storageGB} GB (was $${before.price.toFixed(2)} / ${before.storageGB} GB).`,
    metadata: { planId, before: { price: before.price, storageGB: before.storageGB }, after: { price, storageGB } },
    request: requestMeta(await headers()),
  });

  const updated = await getStreamingPlanPricingWithMeta();
  return NextResponse.json({ data: updated.plans, customized: updated.customized });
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

  const { planId } = parsed.data;
  const before = (await getStreamingPlanPricing())[planId];
  await resetStreamingPlanPricing(planId);
  const after = STREAMING_PLANS[planId];
  await logActivity(prisma, {
    action: "admin.pricing_streaming_reset",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "StreamingPlanPricing",
    entityId: planId,
    summary: `Admin reset streaming plan ${planId} to built-in default $${after.price.toFixed(2)} / ${after.storageGB} GB (was $${before.price.toFixed(2)} / ${before.storageGB} GB).`,
    metadata: { planId, before: { price: before.price, storageGB: before.storageGB }, after: { price: after.price, storageGB: after.storageGB } },
    request: requestMeta(await headers()),
  });

  const updated = await getStreamingPlanPricingWithMeta();
  return NextResponse.json({ data: updated.plans, customized: updated.customized });
}
