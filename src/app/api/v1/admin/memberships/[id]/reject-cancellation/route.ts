import { NextResponse } from "next/server";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import { rejectCancellation, MembershipActionError } from "@/lib/server/membership-actions";

const bodySchema = z.object({
  reason: z.string().min(1),
  message: z.string().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("memberships", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "A reason is required." } }, { status: 400 });
  }

  try {
    const result = await rejectCancellation(id, parsed.data.reason, parsed.data.message, session!.user.id);
    return NextResponse.json({ data: { id: result.id, cancellationStatus: result.cancellationStatus } });
  } catch (err) {
    if (err instanceof MembershipActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
