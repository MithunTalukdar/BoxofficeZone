import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { ensureCreatorPayoutSettings } from "@/lib/server/creator-payouts";

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("finance", "view");
  if (error) return error;

  const settings = await ensureCreatorPayoutSettings(creatorId!);
  return NextResponse.json({ data: settings });
}

const bodySchema = z
  .object({
    preference: z.enum(["auto", "on_demand"]),
    method: z.enum(["bank", "paypal", "upi"]),
    paypalEmail: z.string().email().optional(),
    bankAccountHolder: z.string().optional(),
    bankAccountNumber: z.string().optional(),
    bankIfscSwift: z.string().optional(),
    bankName: z.string().optional(),
    upiId: z.string().optional(),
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
  });

export async function PUT(request: Request) {
  const { creatorId, error } = await requireCreatorAccess("finance", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;
  const userId = creatorId!;

  await ensureCreatorPayoutSettings(userId);

  // Only one payout method is ever "current" — saving a new method type
  // explicitly clears every other type's fields so switching bank→paypal
  // doesn't leave stale bank details sitting in the database.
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

  return NextResponse.json({ data: updated });
}

const preferenceOnlySchema = z.object({ preference: z.enum(["auto", "on_demand"]) });

// Lightweight update for the Withdraw tab's Auto/On-Demand toggle — doesn't
// touch the saved payout method, which is only ever edited from Payment
// Setup (see PUT above).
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
