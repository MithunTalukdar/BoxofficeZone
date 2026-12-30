import { NextResponse } from "next/server";
import { getPlanFeatureRows } from "@/lib/server/planFeatures";
import type { PlanFeatureRoleId } from "@/lib/planFeatureDefaults";

export async function GET(request: Request) {
  const role = new URL(request.url).searchParams.get("role");
  if (role !== "creator" && role !== "organizer") {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "role must be 'creator' or 'organizer'." } },
      { status: 400 },
    );
  }
  const rows = await getPlanFeatureRows(role as PlanFeatureRoleId);
  return NextResponse.json({ data: rows });
}
