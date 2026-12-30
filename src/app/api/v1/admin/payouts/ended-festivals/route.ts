import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Festivals whose SUBMISSION window has already closed, for the admin
// Payouts panel's "Generate Festival-End Batch" picker. "festival_end" is
// defined (see OrganizerPayoutSettings.preference) as "one payout after
// that festival's submission window closes" — not the event dates, since
// submission fee revenue (the bulk of what a festival_end payout usually
// covers) is fully known once submissions close, well before the event
// itself runs.
export async function GET() {
  const { error } = await requireChannelPermission("payouts", "view");
  if (error) return error;

  const festivals = await prisma.festival.findMany({
    where: { submissionCloseDate: { lt: new Date() } },
    select: {
      id: true,
      name: true,
      submissionCloseDate: true,
      organizer: { select: { id: true, name: true, email: true } },
    },
    orderBy: { submissionCloseDate: "desc" },
    take: 200,
  });

  return NextResponse.json({ data: festivals });
}
