import { NextResponse } from "next/server";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { buildOrganizerTransactions, OrganizerTransactionRateUnavailableError } from "@/lib/server/organizer-transactions";

// Every transaction the organizer dashboard can show — see
// buildOrganizerTransactions for the full breakdown of real records this
// aggregates (Submission/TicketOrder/Donation/MembershipSubscription/
// WalletAdjustment/OrganizerTransaction/InviteCreditPurchase/
// OrganizerPayoutRequest).
//
// ?history=full also returns revenue already paid out (status "Paid") — used
// by the dashboard Finance Report. Default is the live, unpaid ledger.
export async function GET(req: Request) {
  const { organizerId, error } = await requireOrganizerAccess("finance", "view");
  if (error) return error;

  const includePaidOut = new URL(req.url).searchParams.get("history") === "full";
  try {
    const transactions = await buildOrganizerTransactions(organizerId, { includePaidOut });
    return NextResponse.json({ data: transactions }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    if (err instanceof OrganizerTransactionRateUnavailableError) {
      return NextResponse.json(
        { error: { code: err.code, message: "Exchange rates are temporarily unavailable. Please try again shortly." } },
        { status: 503, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    throw err;
  }
}
