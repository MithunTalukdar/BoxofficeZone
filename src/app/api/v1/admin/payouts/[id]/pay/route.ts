import { NextResponse } from "next/server";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import { markPayoutPaid } from "@/lib/server/payouts";

const bodySchema = z.object({ referenceNote: z.string().trim().min(1).max(300) });

// Marks an Approved payout as actually paid — this is the admin attesting
// they transferred the money externally (bank transfer, PayPal, UPI). No
// automated transfer happens here; see the plan's "admin-executed" scope.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("payouts", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "A reference note is required to mark a payout as paid.", details: parsed.error.issues } }, { status: 400 });
  }

  const result = await markPayoutPaid(id, session!.user.id, parsed.data.referenceNote);
  if (!result.ok) {
    return NextResponse.json({ error: { code: result.code, message: result.message } }, { status: result.code === "NOT_FOUND" ? 404 : 409 });
  }
  return NextResponse.json({ data: { ok: true } });
}
