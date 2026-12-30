import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import fs from "fs";
import path from "path";
import { getCurrencySymbol } from "@/lib/currency";
import { pdfMoney, renderExecutiveInvoicePdf } from "@/lib/pdf-invoice-theme";

let cachedLogoDataUrl: string | null | undefined;

function getLogoDataUrl(): string | null {
  if (cachedLogoDataUrl !== undefined) return cachedLogoDataUrl;
  try {
    const buf = fs.readFileSync(path.join(process.cwd(), "public", "Boxofficezoneicon.png"));
    cachedLogoDataUrl = `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    cachedLogoDataUrl = null;
  }
  return cachedLogoDataUrl;
}

export interface TicketInvoiceLine {
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  venueName?: string | null;
  sessionTitle?: string | null;
  eventDate?: string | null;
  eventTime?: string | null;
}

export function buildTicketInvoicePdf(params: {
  festivalName: string;
  festivalLocation: string;
  eventDateLabel: string;
  bookingRef: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string;
  purchaseDateLabel: string;
  lines: TicketInvoiceLine[];
  discount?: { code: string; amount: number };
  ticketProtectionFee?: number;
  totalPaid: number;
  currency?: string;
}): Buffer {
  const {
    festivalName, festivalLocation, eventDateLabel, bookingRef, buyerName, buyerEmail, buyerPhone,
    purchaseDateLabel, lines, discount, ticketProtectionFee, totalPaid, currency,
  } = params;

  const symbol = getCurrencySymbol(currency);
  const money = (n: number) => pdfMoney(symbol, n);
  const ticketsSubtotal = lines.reduce((s, l) => s + l.subtotal, 0);

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const rows = lines.map((l, idx) => {
    const schedule = [l.sessionTitle, l.venueName, l.eventDate, l.eventTime].filter(Boolean).join(" · ");
    return [
      String(idx + 1),
      schedule ? `${l.name}\n${schedule}` : l.name,
      String(l.quantity),
      money(l.unitPrice),
      money(l.subtotal),
    ];
  });

  const summaryLines = [
    { label: "Tickets Subtotal", value: money(ticketsSubtotal), tone: "default" as const },
    ...(discount
      ? [{ label: `Coupon (${discount.code})`, value: `-${money(discount.amount)}`, tone: "discount" as const }]
      : []),
    ...(ticketProtectionFee
      ? [{ label: "Ticket Protection", value: `+${money(ticketProtectionFee)}`, tone: "muted" as const }]
      : []),
  ];

  renderExecutiveInvoicePdf(doc, autoTable, {
    logoData: getLogoDataUrl(),
    documentLabel: "Booking Confirmation",
    issuedDate: purchaseDateLabel,
    heroTitle: festivalName,
    heroSubtitle: `${festivalLocation} · ${eventDateLabel}`,
    statusLabel: "CONFIRMED",
    meta: [
      { label: "Booking Ref", value: bookingRef },
      { label: "Issued Date", value: purchaseDateLabel },
      { label: "Tickets Count", value: String(lines.reduce((s, l) => s + l.quantity, 0)) },
      { label: "Currency", value: currency ?? "USD" },
    ],
    parties: [
      {
        heading: "Attendee Information",
        name: buyerName,
        lines: [buyerEmail, buyerPhone ?? null],
      },
      {
        heading: "Event Venue & Host",
        name: festivalName,
        lines: [festivalLocation, eventDateLabel, "Ticketed via BoxOfficeZone"],
      },
    ],
    itemsTable: {
      sectionTitle: "Tickets Purchased",
      head: ["#", "Ticket Type / Schedule", "Qty", "Unit Price", "Subtotal"],
      body: rows,
      align: ["center", "left", "center", "right", "right"],
      columnWidths: { 0: 30, 2: 44, 3: 84, 4: 90 },
    },
    summaryLines,
    totalLabel: "Total Paid",
    totalValue: money(totalPaid),
    notesTitle: "Check-In & Entry Notes",
    notesBody: [
      "Present this booking confirmation with a valid photo ID at the venue entrance.",
      `Booking Reference: ${bookingRef}.`,
      "Questions? Contact support@boxofficezone.com.",
    ],
    footerNote: "BoxOfficeZone · Official Booking Confirmation · Present with valid photo ID at entry.",
  });

  return Buffer.from(doc.output("arraybuffer"));
}
