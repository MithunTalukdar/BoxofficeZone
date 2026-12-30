import { NextResponse } from "next/server";
import { isValidCronRequest } from "@/lib/server/cron-auth";
import { runWorkshopReminderSweep } from "@/lib/server/workshop-reminders";

export async function POST(request: Request) {
  if (!isValidCronRequest(request)) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Invalid or missing cron secret." } },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const result = await runWorkshopReminderSweep();
  return NextResponse.json({ data: result }, { headers: { "Cache-Control": "private, no-store" } });
}
