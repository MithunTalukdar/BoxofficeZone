import { NextResponse } from "next/server";
import { isValidCronRequest } from "@/lib/server/cron-auth";
import { runPaymentReconciliationSweep } from "@/lib/server/admin-crons";

export async function POST(request: Request) {
  if (!isValidCronRequest(request)) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Invalid or missing cron secret." } }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  }
  return NextResponse.json({ data: await runPaymentReconciliationSweep() }, { headers: { "Cache-Control": "private, no-store" } });
}
