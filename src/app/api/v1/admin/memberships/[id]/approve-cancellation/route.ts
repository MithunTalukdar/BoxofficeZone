import { NextResponse } from "next/server";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import { approveCancellation, MembershipActionError } from "@/lib/server/membership-actions";

const bodySchema = z.object({
  refundMode: z.enum(["standard", "full"]).optional(),
  message: z.string().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("memberships", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request body." } }, { status: 400 });
  }

  try {
    const result = await approveCancellation(id, { ...parsed.data, adminId: session!.user.id });
    return NextResponse.json({ data: { refundAmount: result.refundAmount, walletCredit: result.walletCredit } });
  } catch (err) {
    if (err instanceof MembershipActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
