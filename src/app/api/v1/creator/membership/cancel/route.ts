import { NextResponse } from "next/server";
import { requireCreator } from "@/lib/creator-auth";
import { requestCancellation, MembershipActionError } from "@/lib/server/membership-actions";

export async function POST() {
  const { session, error } = await requireCreator();
  if (error) return error;

  try {
    const data = await requestCancellation(session!.user.id, "creator");
    return NextResponse.json({ data: { cancellationStatus: data.cancellationStatus } });
  } catch (err) {
    if (err instanceof MembershipActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
