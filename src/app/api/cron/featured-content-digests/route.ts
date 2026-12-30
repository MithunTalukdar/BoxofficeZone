import { NextResponse } from "next/server";
import { isValidCronRequest } from "@/lib/server/cron-auth";
import { runFeaturedFestivalsDigest, runFeaturedProjectsDigest } from "@/lib/server/featured-content-digests";

// Manual/backup trigger — see cart-reminders/route.ts for why this exists
// alongside the in-process node-cron schedule.
export async function POST(request: Request) {
  if (!isValidCronRequest(request)) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Invalid or missing cron secret." } }, { status: 401 });
  }

  const festivals = await runFeaturedFestivalsDigest();
  const projects = await runFeaturedProjectsDigest();
  return NextResponse.json({ data: { festivals, projects } });
}
