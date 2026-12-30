import { NextResponse } from "next/server";
import { isValidCronRequest } from "@/lib/server/cron-auth";
import { runTicketEmailSweep } from "@/lib/server/ticket-email-reminders";

// Manual/backup trigger for the hourly ticket-email sweep — the primary
// schedule runs in-process via node-cron (see src/instrumentation.ts), since
// this app runs as a long-lived process on a VPS rather than serverless.
// This route exists for ops testing and as a fallback if the process
// restarts mid-hour and misses the scheduled run.
export async function POST(request: Request) {
  if (!isValidCronRequest(request)) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Invalid or missing cron secret." } }, { status: 401 });
  }

  const result = await runTicketEmailSweep();
  return NextResponse.json({ data: result });
}
