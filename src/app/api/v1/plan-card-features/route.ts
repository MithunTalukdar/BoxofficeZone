import { NextResponse } from "next/server";
import { getPlanCardFeatures } from "@/lib/server/planFeatures";

export async function GET(request: Request) {
  const role = new URL(request.url).searchParams.get("role");
  if (role !== "creator" && role !== "organizer") {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "role must be 'creator' or 'organizer'." } },
      { status: 400 },
    );
  }
  return NextResponse.json({ data: await getPlanCardFeatures(role) });
}
