import { NextResponse } from "next/server";
import { requireOrganizer } from "@/lib/organizer-auth";
import { downgradeMembership, MembershipActionError } from "@/lib/server/membership-actions";

export async function POST() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  try {
    const data = await downgradeMembership(session!.user.id, "organizer");
    return NextResponse.json({ data: { refundAmount: data.refundAmount, walletCredit: data.walletCredit } });
  } catch (err) {
    if (err instanceof MembershipActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
