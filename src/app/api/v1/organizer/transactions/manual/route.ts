import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";

const TXN_TYPES = ["Submission Fees", "Ticket Sales", "Marketing Services", "Design Services", "Membership Plans", "Awards/Prize Amount"] as const;
const TXN_STATUSES = ["Received", "Paid", "Refunded", "Processing"] as const;

const bodySchema = z.object({
  date: z.string().refine((s) => !Number.isNaN(new Date(s).getTime()), "Invalid date"),
  type: z.enum(TXN_TYPES),
  project: z.string().min(1).max(200),
  festival: z.string().max(200).optional(),
  amount: z.number().positive().max(1_000_000),
  status: z.enum(TXN_STATUSES),
});

// Transactions the organizer records by hand — for money that changed hands
// outside the platform's automatic flows, so there's no Submission/
// TicketOrder/MembershipSubscription/WalletAdjustment row backing it (e.g. a
// marketing purchase paid directly, a cash prize payout to a creator).
export async function POST(request: Request) {
  const { organizerId, error } = await requireOrganizerAccess("finance", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const { date, type, project, festival, amount, status } = parsed.data;
  const txn = await prisma.organizerTransaction.create({
    data: { organizerId, date: new Date(date), type, project, festival: festival || null, amount, status },
  });

  return NextResponse.json({
    data: {
      id: `MAN-${txn.id.slice(-8).toUpperCase()}`,
      date: txn.date.toISOString().slice(0, 10),
      type: txn.type,
      project: txn.project,
      festival: txn.festival ?? "BoxOfficeZone",
      amount: `$${Number(txn.amount).toFixed(2)}`,
      status: txn.status,
      invoiceNumber: `MAN-${txn.id.slice(-8).toUpperCase()}`,
      lineItems: [{ label: txn.project, amount: Number(txn.amount) }],
    },
  });
}
