import { NextResponse } from "next/server";
import { getMembershipPricing } from "@/lib/server/pricing";
import type { MembershipRole } from "@/lib/membership";

export async function GET(request: Request) {
  const role = new URL(request.url).searchParams.get("role");
  if (role !== "creator" && role !== "organizer") {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "role must be 'creator' or 'organizer'." } },
      { status: 400 },
    );
  }
  const pricing = await getMembershipPricing(role as MembershipRole);
  return NextResponse.json({ data: pricing });
}
