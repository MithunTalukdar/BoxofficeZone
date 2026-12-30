import { NextResponse } from "next/server";
import { requireCreator } from "@/lib/creator-auth";
import { downgradeMembership, MembershipActionError } from "@/lib/server/membership-actions";

export async function POST() {
  const { session, error } = await requireCreator();
  if (error) return error;

  try {
    const data = await downgradeMembership(session!.user.id, "creator");
    return NextResponse.json({ data: { refundAmount: data.refundAmount, walletCredit: data.walletCredit } });
  } catch (err) {
    if (err instanceof MembershipActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
