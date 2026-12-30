import { NextResponse } from "next/server";
import { getInviteCreditPlans } from "@/lib/server/inviteCredits";

// Public (any signed-in organizer, any plan) — powers the "Buy Submitter
// Invite Credits" checkout on the Upgrade page.
export async function GET() {
  const plans = await getInviteCreditPlans();
  return NextResponse.json({ data: plans });
}
