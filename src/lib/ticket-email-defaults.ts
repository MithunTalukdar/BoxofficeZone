export type TicketEmailStatus = "Confirmation" | "Refunded" | "Partially Refunded" | "Cancelled";

export const TICKET_EMAIL_STATUSES: { id: TicketEmailStatus; label: string }[] = [
  { id: "Confirmation", label: "Confirmation" },
  { id: "Refunded", label: "Refunded" },
  { id: "Partially Refunded", label: "Partially Refunded" },
  { id: "Cancelled", label: "Cancelled" },
];

export const TICKET_EMAIL_VARIABLES = ["[Attendee Name]", "[Ticket Type]", "[Order ID]", "[Festival Name]", "[Event Date]", "[Event Time]", "[Venue]", "[Amount]"];

function toHtml(text: string) {
  return text.split("\n\n").map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
}

export type DefaultTicketTemplate = { status: TicketEmailStatus; subject: string; bodyHtml: string; autoSend: boolean };

// Used both to seed the panel before an organizer has saved anything, and as
// the fallback in sendBookingConfirmationEmail/sendTicketRefundConfirmationEmail
// when no row exists in TicketEmailTemplate yet.
export const DEFAULT_TICKET_TEMPLATES: DefaultTicketTemplate[] = [
  {
    status: "Confirmation",
    subject: "Your ticket is confirmed — [Festival Name]",
    bodyHtml: toHtml(
      "Dear [Attendee Name],\n\nThank you for purchasing your ticket! Your booking is confirmed.\n\nTicket: [Ticket Type]\nOrder: [Order ID]\nDate: [Event Date]\nTime: [Event Time]\nVenue: [Venue]\n\nWe look forward to seeing you.\n\n[Festival Name] Team",
    ),
    autoSend: false,
  },
  {
    status: "Refunded",
    subject: "Your refund has been processed — [Festival Name]",
    bodyHtml: toHtml(
      "Dear [Attendee Name],\n\nYour refund for [Ticket Type] has been processed successfully. Please allow 5–7 business days for it to reflect in your account.\n\nOrder: [Order ID]\nDate: [Event Date]\nTime: [Event Time]\nVenue: [Venue]\nAmount: [Amount]\n\nIf you have any questions, please contact us.\n\n[Festival Name] Team",
    ),
    autoSend: false,
  },
  {
    status: "Partially Refunded",
    subject: "Your partial refund has been processed — [Festival Name]",
    bodyHtml: toHtml(
      "Dear [Attendee Name],\n\nA partial refund for your [Ticket Type] booking has been processed. Your remaining tickets are still confirmed and valid. Please allow 5–7 business days for the refund to reflect in your account.\n\nOrder: [Order ID]\nDate: [Event Date]\nTime: [Event Time]\nVenue: [Venue]\nRefunded: [Amount]\n\nIf you have any questions, please contact us.\n\n[Festival Name] Team",
    ),
    autoSend: false,
  },
  {
    status: "Cancelled",
    subject: "Your booking has been cancelled — [Festival Name]",
    bodyHtml: toHtml(
      "Dear [Attendee Name],\n\nYour booking for [Ticket Type] has been cancelled as requested. Any refund due will be sent to your original payment method within 5–7 business days.\n\nOrder: [Order ID]\nDate: [Event Date]\nTime: [Event Time]\nVenue: [Venue]\nRefund: [Amount]\n\nIf you didn't request this, please contact us right away.\n\n[Festival Name] Team",
    ),
    autoSend: false,
  },
];
