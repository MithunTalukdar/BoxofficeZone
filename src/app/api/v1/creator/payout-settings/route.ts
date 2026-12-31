import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { ensureCreatorPayoutSettings } from "@/lib/server/creator-payouts";
import {
  PAYOUT_METHOD_KEYS,
  cleanExtraFieldsForMethod,
  getPayoutMethodExtras,
  mergePayoutSettingsWithExtras,
  payoutExtrasFieldsSchema,
  setPayoutMethodExtras,
  validateExtraPayoutMethod,
} from "@/lib/server/payout-method-extras";

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("finance", "view");
  if (error) return error;

  const settings = await ensureCreatorPayoutSettings(creatorId!);
  const extras = await getPayoutMethodExtras("creator", creatorId!);
  return NextResponse.json({ data: mergePayoutSettingsWithExtras(settings, extras) });
}

const bodySchema = z
  .object({
    preference: z.enum(["auto", "on_demand"]),
    method: z.enum(PAYOUT_METHOD_KEYS),
    paypalEmail: z.string().email().optional(),
    bankAccountHolder: z.string().optional(),
    bankAccountNumber: z.string().optional(),
    bankIfscSwift: z.string().optional(),
    bankName: z.string().optional(),
    upiId: z.string().optional(),
    ...payoutExtrasFieldsSchema,
  })
  .superRefine((b, ctx) => {
    if (b.method === "paypal" && !b.paypalEmail) {
      ctx.addIssue({ code: "custom", message: "PayPal email is required.", path: ["paypalEmail"] });
    }
    if (b.method === "bank" && (!b.bankAccountHolder || !b.bankAccountNumber)) {
      ctx.addIssue({ code: "custom", message: "Account holder name and account number are required.", path: ["bankAccountNumber"] });
    }
    if (b.method === "upi" && !b.upiId) {
      ctx.addIssue({ code: "custom", message: "UPI ID is required.", path: ["upiId"] });
    }
    validateExtraPayoutMethod(b, ctx);
  });

export async function PUT(request: Request) {
  const { creatorId, error } = await requireCreatorAccess("finance", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Invalid request body.",
          details: parsed.error.issues,
        },
      },
      { status: 400 },
    );
  }
  const b = parsed.data;
  const userId = creatorId!;

  await ensureCreatorPayoutSettings(userId);

  const methodFields = {
    paypalEmail: b.method === "paypal" ? (b.paypalEmail ?? null) : null,
    bankAccountHolder: b.method === "bank" ? (b.bankAccountHolder ?? null) : null,
    bankAccountNumber: b.method === "bank" ? (b.bankAccountNumber ?? null) : null,
    bankIfscSwift: b.method === "bank" ? (b.bankIfscSwift ?? null) : null,
    bankName: b.method === "bank" ? (b.bankName ?? null) : null,
    upiId: b.method === "upi" ? (b.upiId ?? null) : null,
  };

  const updated = await prisma.creatorPayoutSettings.update({
    where: { userId },
    data: { preference: b.preference, method: b.method, ...methodFields },
  });

  const extras = cleanExtraFieldsForMethod(b.method, b);
  await setPayoutMethodExtras("creator", userId, extras);

  return NextResponse.json({ data: mergePayoutSettingsWithExtras(updated, extras) });
}

const preferenceOnlySchema = z.object({ preference: z.enum(["auto", "on_demand"]) });

export async function PATCH(request: Request) {
  const { creatorId, error } = await requireCreatorAccess("finance", "manage");
  if (error) return error;

  const parsed = preferenceOnlySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const userId = creatorId!;
  await ensureCreatorPayoutSettings(userId);
  const updated = await prisma.creatorPayoutSettings.update({
    where: { userId },
    data: { preference: parsed.data.preference },
  });

  return NextResponse.json({ data: updated });
}
