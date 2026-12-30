import { NextResponse } from "next/server";
import { isValidCronRequest } from "@/lib/server/cron-auth";
import { runAccountPurgeSweep } from "@/lib/server/account-deletion";

// Manual/backup trigger — the daily run is scheduled in-process (see src/instrumentation.ts).
export async function POST(request: Request) {
  if (!isValidCronRequest(request)) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Invalid or missing cron secret." } }, { status: 401 });
  }

  const result = await runAccountPurgeSweep();
  return NextResponse.json({ data: result });
}
