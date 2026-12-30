import { NextResponse } from "next/server";
import { isValidCronRequest } from "@/lib/server/cron-auth";
import { runOrganizerNowSubmittingDigest } from "@/lib/server/organizer-submissions-digest";

// Manual/backup trigger — see cart-reminders/route.ts for why this exists
// alongside the in-process node-cron schedule.
export async function POST(request: Request) {
  if (!isValidCronRequest(request)) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Invalid or missing cron secret." } }, { status: 401 });
  }

  const result = await runOrganizerNowSubmittingDigest();
  return NextResponse.json({ data: result });
}
