import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { getActiveReviewCriteria } from "@/lib/server/review-criteria";

// Public, read-only: the current admin-configured list of rating categories
// (beyond the fixed "Overall Rating" star), used to render every "rate the
// festival" form and review display in the exact order/labels admin set.
export async function GET() {
  if (!hasConfiguredDatabase()) return NextResponse.json({ data: [] });
  const criteria = await getActiveReviewCriteria();
  return NextResponse.json({ data: criteria });
}
