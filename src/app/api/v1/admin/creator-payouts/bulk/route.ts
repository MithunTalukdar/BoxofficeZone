import { NextResponse } from "next/server";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import { approveCreatorPayout, rejectCreatorPayout, markCreatorPayoutPaid } from "@/lib/server/creator-payouts";

const bodySchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(200),
  action: z.enum(["approve", "pay", "reject"]),
  referenceNote: z.string().trim().min(1).max(300).optional(),
  reason: z.string().trim().min(1).max(500).optional(),
});

// Applies the same transition to every id — never fails the whole batch
// for one bad row, just reports which ones didn't go through and why.
export async function POST(req: Request) {
  const { session, error } = await requireChannelPermission("creator-payouts", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  if (b.action === "pay" && !b.referenceNote) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "A reference note is required to mark payouts as paid." } }, { status: 400 });
  }
  if (b.action === "reject" && !b.reason) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "A reason is required to reject payouts." } }, { status: 400 });
  }

  const succeeded: string[] = [];
  const failed: { id: string; code: string; message: string }[] = [];

  for (const id of b.ids) {
    const result =
      b.action === "approve"
        ? await approveCreatorPayout(id, session!.user.id)
        : b.action === "pay"
        ? await markCreatorPayoutPaid(id, session!.user.id, b.referenceNote!)
        : await rejectCreatorPayout(id, b.reason!);

    if (result.ok) succeeded.push(id);
    else failed.push({ id, code: result.code, message: result.message });
  }

  return NextResponse.json({ data: { succeeded, failed } });
}
