import { NextResponse } from "next/server";
import { isValidCronRequest } from "@/lib/server/cron-auth";
import { runVirtualScreeningLinkSweep } from "@/lib/server/screening-link-emails";

// Manual/backup trigger for the 15-minute virtual-screening-link sweep — the
// primary schedule runs in-process via node-cron (see src/instrumentation.ts).
// This route exists for ops testing and as a fallback if the process
// restarts and misses a scheduled run.
export async function POST(request: Request) {
  if (!isValidCronRequest(request)) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Invalid or missing cron secret." } }, { status: 401 });
  }

  const result = await runVirtualScreeningLinkSweep();
  return NextResponse.json({ data: result });
}
