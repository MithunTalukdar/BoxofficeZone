import { NextResponse } from "next/server";
import { requireChannelPermission } from "@/lib/admin-auth";
import { runCreatorAutoWithdrawSweep } from "@/lib/server/creator-auto-withdraw";

// Manual trigger for the same sweep the monthly cron runs (see
// src/instrumentation.ts) — lets an admin run it on demand instead of
// waiting for the 1st of the month, mirroring the organizer "Create This
// Month's Payouts" button in AdminPayoutsPanel.
export async function POST() {
  const { error } = await requireChannelPermission("creator-payouts", "edit");
  if (error) return error;

  const result = await runCreatorAutoWithdrawSweep();
  return NextResponse.json({ data: result });
}
