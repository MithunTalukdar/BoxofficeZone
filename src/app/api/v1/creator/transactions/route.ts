import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function GET() {
  const { creatorId, creator, error } = await requireCreatorAccess("finance", "view");
  if (error) return error;
  const userId = creatorId!;
  const email = creator!.email;

  const [submissions, ticketOrders, memberships, marketingBookings] = await Promise.all([
    prisma.submission.findMany({
      where: { creatorId: userId },
      include: { project: { select: { title: true } }, festival: { select: { name: true } } },
      orderBy: { submittedAt: "desc" },
    }),
    prisma.ticketOrder.findMany({
      where: { buyerEmail: { equals: email, mode: "insensitive" } },
      include: { festival: { select: { name: true } }, ticketType: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.membershipSubscription.findMany({
      where: { userId, role: "creator" },
      orderBy: { purchasedAt: "desc" },
    }),
    prisma.marketingBooking.findMany({
      where: { userId, role: "creator" },
      include: { service: { select: { title: true } }, project: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const submissionTxns = submissions.map((s) => ({
    id: `SUB-${s.trackingCode ?? s.trackingNumber}`,
    date: formatDate(s.submittedAt),
    type: "Submissions" as const,
    details: s.project.title,
    festival: s.festival.name,
    amount: Number(s.totalPaid),
    // No refund/payment-reversal is ever recorded against a Submission in
    // this system, so a real charge here is always "Paid" — never fabricate
    // a "Refunded" state withdrawing the project doesn't actually produce.
    status: "Paid" as const,
    downloadUrl: `/api/v1/submissions/${s.id}/invoice`,
  }));

  // One row per (bookingRef, ticketTypeId) is the intended shape — a single
  // checkout can buy several ticket TYPES at once, each getting its own row
  // that shares the same bookingRef. Any exact duplicates beyond that (same
  // booking, same ticket type, more than one row) are collapsed to the first
  // occurrence so the same purchase never shows as several line items.
  const seenTicketLines = new Set<string>();
  const ticketTxns = ticketOrders
    .filter((o) => {
      const key = `${o.bookingRef}::${o.ticketTypeId}`;
      if (seenTicketLines.has(key)) return false;
      seenTicketLines.add(key);
      return true;
    })
    .map((o) => ({
      id: `TKT-${o.bookingRef}-${o.id.slice(-4).toUpperCase()}`,
      date: formatDate(o.createdAt),
      type: "Tickets" as const,
      // o.total is always the ORIGINAL purchase amount — never shrunk by a
      // refund (see the schema comment on TicketOrder.refundedQuantity).
      details: `${o.festival.name} — ${o.ticketType.name}`,
      festival: o.festival.name,
      amount: Number(o.total),
      status: o.status === "Refunded" || o.status === "Partially Refunded" ? ("Refunded" as const) : ("Paid" as const),
      downloadUrl: `/api/v1/tickets/${o.id}/invoice`,
    }));

  const membershipTxns = memberships.map((m) => ({
    id: `MEM-${m.id.slice(-8).toUpperCase()}`,
    date: formatDate(m.purchasedAt),
    type: "Membership Plans" as const,
    details: `${m.planId[0].toUpperCase()}${m.planId.slice(1)} Membership — ${m.billing === "annual" ? "Annual" : "Monthly"}`,
    festival: "BoxOfficeZone",
    amount: Number(m.amount),
    status: m.status === "cancelled" && m.refundAmount && Number(m.refundAmount) > 0 ? ("Refunded" as const) : ("Paid" as const),
    downloadUrl: `/api/v1/creator/membership/invoice/${m.id}`,
  }));

  const marketingTxns = marketingBookings.map((b) => ({
    id: `MKT-${b.id.slice(-8).toUpperCase()}`,
    date: formatDate(b.createdAt),
    type: "Marketing Services" as const,
    details: `${b.service.title} — ${b.project?.title ?? "Project"} (${b.tierLabel})`,
    festival: "BoxOfficeZone",
    amount: Number(b.price) + (b.requiresUpgrade && b.upgradeAddOn ? Number(b.upgradeAddOn) : 0),
    status: b.refundAmount && Number(b.refundAmount) > 0 ? ("Refunded" as const) : ("Paid" as const),
    downloadUrl: `/api/v1/marketing/bookings/${b.id}/invoice`,
  }));

  const data = [...submissionTxns, ...ticketTxns, ...membershipTxns, ...marketingTxns].sort((a, b) => b.date.localeCompare(a.date));

  return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
}
