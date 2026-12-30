import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { getHeroStats } from "@/lib/server/hero-stats";
import { DEFAULT_HERO_STATS } from "@/lib/hero-stats";

export const dynamic = "force-dynamic";

// Public: the homepage hero reads this to decide which stats to show.
export async function GET() {
  if (!hasConfiguredDatabase()) {
    return NextResponse.json({ data: DEFAULT_HERO_STATS });
  }
  try {
    return NextResponse.json({ data: await getHeroStats(prisma) });
  } catch {
    return NextResponse.json({ error: { code: "SERVER_ERROR", message: "Could not load hero stats." } }, { status: 500 });
  }
}
