import { NextResponse } from "next/server";
import { requireChannelPermission } from "@/lib/admin-auth";
import { runAutoMembershipSweep } from "@/lib/server/auto-membership";

// Manual "run now" button on the admin panel — lets the admin catch anyone
// eligible immediately after activating a campaign instead of waiting for
// the 15-minute cron sweep.
export async function POST() {
  const { error } = await requireChannelPermission("auto-membership", "edit");
  if (error) return error;

  const result = await runAutoMembershipSweep();
  return NextResponse.json({ data: result });
}
