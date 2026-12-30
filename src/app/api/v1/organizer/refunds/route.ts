import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { parseCurrencyCode } from "@/lib/currency";
import { getExchangeRate } from "@/lib/server/geo-currency";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const money = (n: number) => `$${n.toFixed(2)}`;
const ref = (id: string) => `REF-${id.slice(-8).toUpperCase()}`;

type Approval = "Pending" | "Approved" | "Not Approved";
type RefundStatus = "Processing" | "Refunded" | "Failed";

export type RefundRow = {
  id: string;
  date: string;
  refundType: "Ticket Refunds" | "Submission Refunds";
  details: string;
  amount: string;
  status: RefundStatus;
  approval: Approval;
  invoiceNumber: string;
  refundedTo: string | null;
  refundedToEmail: string | null;
  method: string | null;
  requestedOn: string | null;
  processedOn: string | null;
  party: { name: string; email?: string };
};

// Refunds flowing from the organizer's festival back to a ticket buyer or a
// submitter. A ticket refund follows the cancellation workflow: buyer files a
// request → organizer approves/rejects → on approval the refund is initiated
// and the order is marked Refunded. Submission-fee refunds have no automatic
// pipeline, so they surface here from "Refunded" rows the organizer logs on
// the Add Transactions page.
export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("finance", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId);

  const [ticketOrders, manualTxns] = await Promise.all([
    festival
      ? prisma.ticketOrder.findMany({
          where: {
            festivalId: festival.id,
            OR: [{ cancelledAt: { not: null } }, { cancellationStatus: { not: null } }],
          },
          include: { ticketType: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    prisma.organizerTransaction.findMany({
      where: { organizerId, status: "Refunded", type: { in: ["Ticket Sales", "Submission Fees"] } },
      orderBy: { date: "desc" },
    }),
  ]);

  // Ticket amounts are stored in the festival's own currency — normalise to
  // USD so the figures line up with the Transactions ledger. Fail closed if
  // any non-USD conversion rate is unavailable so figures never mix units.
  const currencies = new Set(ticketOrders.map((o) => parseCurrencyCode(o.currency)));
  const usdRates = new Map<string, number>([["USD", 1]]);
  const missingCurrencies: string[] = [];
  await Promise.all(
    [...currencies].filter((c) => c !== "USD").map(async (c) => {
      const rate = await getExchangeRate(c, "USD");
      if (!rate || !Number.isFinite(rate) || rate <= 0) {
        missingCurrencies.push(c);
        return;
      }
      usdRates.set(c, rate);
    }),
  );
  if (missingCurrencies.length > 0) {
    return NextResponse.json(
      { error: { code: "RATE_UNAVAILABLE", message: "Exchange rates are temporarily unavailable. Please try again shortly." } },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const toUsd = (n: number, c: string) => {
    const rate = usdRates.get(parseCurrencyCode(c));
    if (rate === undefined) throw new Error("Missing verified exchange rate");
    return Math.round(n * rate * 100) / 100;
  };

  const ticketRefunds: RefundRow[] = ticketOrders.map((o) => {
    const requested = o.cancellationStatus === "Pending";
    const rejected = o.cancellationStatus === "Rejected";
    const processed = !!o.cancelledAt;

    const status: RefundStatus = processed ? "Refunded" : rejected ? "Failed" : "Processing";
    const approval: Approval = processed ? "Approved" : rejected ? "Not Approved" : "Pending";
    const when = o.cancelledAt ?? o.cancellationRequestedAt ?? o.createdAt;
    const rawAmount = Number(o.refundAmount ?? o.cancellationEstimatedRefund ?? 0);
    const qty = o.cancellationRequestedQty ?? o.quantity;
    const details = rejected
      ? `Cancellation request for ${qty} ${o.ticketType.name} ticket${qty === 1 ? "" : "s"} was rejected.`
      : requested
        ? `Buyer requested to cancel ${qty} ${o.ticketType.name} ticket${qty === 1 ? "" : "s"} — awaiting your approval.`
        : `${qty} ${o.ticketType.name} ticket${qty === 1 ? "" : "s"} cancelled and refunded to the buyer.`;

    return {
      id: ref(o.id),
      date: iso(when),
      refundType: "Ticket Refunds",
      details,
      amount: money(toUsd(rawAmount, o.currency)),
      status,
      approval,
      invoiceNumber: ref(o.id),
      refundedTo: o.buyerName,
      refundedToEmail: o.buyerEmail,
      method: o.refundMethod ?? o.cancellationRefundMethod ?? null,
      requestedOn: o.cancellationRequestedAt ? iso(o.cancellationRequestedAt) : null,
      processedOn: o.cancelledAt ? iso(o.cancelledAt) : null,
      party: { name: o.buyerName, email: o.buyerEmail },
    };
  });

  const submissionRefunds: RefundRow[] = manualTxns.map((t) => ({
    id: ref(t.id),
    date: iso(t.date),
    refundType: t.type === "Ticket Sales" ? "Ticket Refunds" : "Submission Refunds",
    details: t.project,
    amount: money(Number(t.amount)),
    status: "Refunded" as const,
    approval: "Approved" as const,
    invoiceNumber: ref(t.id),
    refundedTo: null,
    refundedToEmail: null,
    method: null,
    requestedOn: null,
    processedOn: iso(t.date),
    party: { name: t.festival ?? "BoxOfficeZone" },
  }));

  const data = [...ticketRefunds, ...submissionRefunds].sort((a, b) => b.date.localeCompare(a.date));
  return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
}
