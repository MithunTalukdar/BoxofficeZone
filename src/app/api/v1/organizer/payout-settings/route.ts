import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { ensurePayoutSettings } from "@/lib/server/payout-settings";

export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const settings = await ensurePayoutSettings(session!.user.id);
  return NextResponse.json({ data: settings });
}

const bodySchema = z
  .object({
    preference: z.enum(["monthly", "festival_end"]),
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
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;
  const userId = session!.user.id;

  await ensurePayoutSettings(userId);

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

  const updated = await prisma.organizerPayoutSettings.update({
    where: { userId },
    data: { preference: b.preference, method: b.method, ...methodFields },
  });

  return NextResponse.json({ data: updated });
}
