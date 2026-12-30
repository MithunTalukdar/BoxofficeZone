import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCreator } from "@/lib/creator-auth";
import { previewMembershipCoupon, MembershipActionError } from "@/lib/server/membership-actions";

const bodySchema = z.object({ code: z.string().min(1) });

export async function POST(request: Request) {
  const { session, error } = await requireCreator();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  try {
    const data = await previewMembershipCoupon(session!.user.id, "creator", parsed.data.code);
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof MembershipActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
