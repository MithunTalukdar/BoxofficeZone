import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { getPaymentProcessingConfig, setPaymentProcessingConfig } from "@/lib/server/payment-processing";

const putSchema = z.object({
  enabled: z.boolean(),
  pct: z.number().min(0).max(100),
  flat: z.number().min(0).max(100),
});

export async function GET() {
  const { error } = await requireChannelPermission("payment-processing", "view");
  if (error) return error;
  return NextResponse.json({ data: await getPaymentProcessingConfig(prisma) });
}

export async function PUT(request: Request) {
  const { session, error } = await requireChannelPermission("payment-processing", "edit");
  if (error) return error;

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Enter a valid percentage (0–100) and a non-negative flat charge.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const before = await getPaymentProcessingConfig(prisma);
  await setPaymentProcessingConfig(prisma, parsed.data);

  const summary = !parsed.data.enabled
    ? `Admin turned payment processing OFF — organizers are not charged a processing fee.`
    : !before.enabled
      ? `Admin turned payment processing ON at ${parsed.data.pct}% + $${parsed.data.flat.toFixed(2)}/transaction.`
      : `Admin set the payment-processing fee to ${parsed.data.pct}% + $${parsed.data.flat.toFixed(2)}/transaction (was ${before.pct}% + $${before.flat.toFixed(2)}).`;
  await logActivity(prisma, {
    action: "admin.finance_payment_processing_update",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "PlatformSetting",
    entityId: "singleton",
    summary,
    request: requestMeta(await headers()),
  });

  return NextResponse.json({ data: parsed.data });
}
