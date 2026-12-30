import { NextResponse } from "next/server";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import { approveCreatorPayout, rejectCreatorPayout } from "@/lib/server/creator-payouts";

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve") }),
  z.object({ action: z.literal("reject"), reason: z.string().trim().min(1).max(500) }),
]);

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("creator-payouts", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }

  const result =
    parsed.data.action === "approve"
      ? await approveCreatorPayout(id, session!.user.id)
      : await rejectCreatorPayout(id, parsed.data.reason);

  if (!result.ok) {
    return NextResponse.json({ error: { code: result.code, message: result.message } }, { status: result.code === "NOT_FOUND" ? 404 : 409 });
  }
  return NextResponse.json({ data: { ok: true } });
}
