import { NextResponse } from "next/server";
import { requireOrganizer } from "@/lib/organizer-auth";
import { requestCancellation, MembershipActionError } from "@/lib/server/membership-actions";

export async function POST() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  try {
    const data = await requestCancellation(session!.user.id, "organizer");
    return NextResponse.json({ data: { cancellationStatus: data.cancellationStatus } });
  } catch (err) {
    if (err instanceof MembershipActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
