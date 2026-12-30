import { NextResponse } from "next/server";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { getOrganizerExpenses, OrganizerExpenseRateUnavailableError } from "@/lib/server/organizer-expenses";

export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("finance", "view");
  if (error) return error;

  try {
    const data = await getOrganizerExpenses(organizerId);
    return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    if (err instanceof OrganizerExpenseRateUnavailableError) {
      return NextResponse.json(
        { error: { code: err.code, message: "Exchange rates are temporarily unavailable. Please try again shortly." } },
        { status: 503, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    throw err;
  }
}
