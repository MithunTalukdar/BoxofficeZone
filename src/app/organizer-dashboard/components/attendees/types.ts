import type { CustomAnswers, TicketFormConfig } from "@/lib/ticket-form-config";

export type Attendee = {
  id: string;
  bookingRef: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string | null;
  ticketType: string;
  ticketDate: string | null;
  ticketTime: string | null;
  venueName: string | null;
  quantity: number;
  checkedInCount: number;
  unitPrice: string;
  // The still-active, post-discount amount — correctly 0 once fully
  // refunded, or fully covered by a coupon.
  total: string;
  // How much of a coupon discount is still active on this row (proportional
  // to any partial refund) — null when no discount code was used. `total`
  // above is already net of this; shown separately so the organizer can see
  // both the amount charged and how much the coupon saved.
  discountAmount: string | null;
  // What was actually refunded, if anything — null unless status is
  // Refunded/Partially Refunded. Show this alongside `total` for a refunded
  // row instead of just the (correctly zero) remaining value.
  refundAmount: string | null;
  // For a refunded row: what the buyer originally paid (after any coupon) and what is still
  // kept after the refund (paid − refunded, e.g. the cancellation fee). null when never refunded.
  paidTotal: string | null;
  keptTotal: string | null;
  currency: string;
  status: string;
  ticketProtection: boolean;
  discountCode: string | null;
  // The real payment method used (Cash/Online/Free for manual Box Office
  // entries, Card/PayPal/Free for checkout orders) — never "Discount Code";
  // a coupon affects the amount charged, not how the buyer paid.
  paymentMethod: string;
  isCreator: boolean;
  creatorUsername: string | null;
  date: string;
  // ISO timestamp the order was placed — drives the time filter and the "New" filter.
  createdAt: string;
  // True when the order was fully cancelled through the buyer cancellation flow.
  cancelled: boolean;
  // Set when the organizer archived this order out of Manage Attendees.
  archivedAt?: string | null;
  cancellationStatus: "Pending" | "Rejected" | null;
  cancellationRequestedQty: number | null;
  cancellationRequestedAt: string | null;
  cancellationEstimatedRefund: string | null;
  cancellationRefundMethod: string | null;
  // Set only while cancellationStatus === "Pending" — distinguishes "still
  // awaiting my (organizer) review" from "I already approved it, now
  // awaiting admin" (TicketOrder.cancellationStatus alone stays "Pending"
  // through both stages of the two-stage refund flow).
  refundRequestStatus: "pending_organizer" | "pending_admin" | null;
  source: "checkout" | "manual";
  customAnswers: CustomAnswers | null;
  formConfig: TicketFormConfig | null;
};

export function formatEventSchedule(a: Pick<Attendee, "ticketDate" | "ticketTime">) {
  // Ticket type dates/times are free text and sometimes stored as a range
  // ("2026-10-02 to 2026-10-11"); only ever show a single date, not a range.
  let dateStr = a.ticketDate?.split(/\s+to\s+/i)[0]?.trim() || null;
  const timeStr = a.ticketTime?.trim() || null;

  if (dateStr) {
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) {
      dateStr = parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }
  }

  if (!dateStr && !timeStr) return "—";
  if (dateStr && timeStr) return `${dateStr} · ${timeStr}`;
  return dateStr ?? timeStr ?? "—";
}
