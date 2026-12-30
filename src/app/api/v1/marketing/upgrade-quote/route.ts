import { NextResponse } from "next/server";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { computeUpgradeQuote } from "@/lib/server/marketing-upgrade";

// Live preview for the checkout screen — the authoritative charge is always
// recomputed server-side again in POST /api/v1/marketing/bookings.
export async function GET(req: Request) {
  const { session, creatorId, error } = await requireCreatorAccess("marketing", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role");
  const tierKey = searchParams.get("tierKey");
  if (role !== "creator" && role !== "organizer") {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "role must be creator or organizer." } }, { status: 400 });
  }
  if (!tierKey) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "tierKey is required." } }, { status: 400 });
  }

  if (role === "organizer" && creatorId !== session!.user.id) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Cannot request organizer upgrade quotes from a creator team workspace." } }, { status: 403 });
  }
  const quote = await computeUpgradeQuote(role === "creator" ? creatorId! : session!.user.id, role, tierKey);
  return NextResponse.json({ data: quote });
}
