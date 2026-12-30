import { NextResponse } from "next/server";
import { isValidCronRequest } from "@/lib/server/cron-auth";
import { runFestivalStatusNoticeSweep } from "@/lib/server/festival-status-notices";

// Manual/backup trigger — the daily run is scheduled in-process (see src/instrumentation.ts).
export async function POST(request: Request) {
  if (!isValidCronRequest(request)) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Invalid or missing cron secret." } }, { status: 401 });
  }

  const result = await runFestivalStatusNoticeSweep();
  return NextResponse.json({ data: result });
}
