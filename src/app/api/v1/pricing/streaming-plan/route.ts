import { NextResponse } from "next/server";
import { getStreamingPlanPricing } from "@/lib/server/pricing";

export async function GET() {
  const pricing = await getStreamingPlanPricing();
  return NextResponse.json({ data: pricing });
}
