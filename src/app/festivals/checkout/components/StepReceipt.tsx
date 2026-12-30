"use client";
import { ticketSummary, type TicketCoupon, type TicketPayment } from "@/lib/ticket-summary";


import Link from "next/link";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Festival } from "@/lib/data";
import type { SelectedTicket, UserDetails } from "./CheckoutClient";
import { loadBrandLogo } from "@/lib/pdf-brand";
import { pdfMoney, renderExecutiveInvoicePdf } from "@/lib/pdf-invoice-theme";

/* ── Icons ── */
function IconCheck() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconPrint() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}
function IconGlobe() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" /><path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}

/* ── Row component ── */
function Row({ label, value, highlight }: { label: string; value: React.ReactNode; highlight?: boolean }) {
  return (
    <tr className="border-b border-slate-100 dark:border-slate-800 last:border-0">
      <td className="py-3 pr-4 text-xs font-semibold text-slate-500 dark:text-slate-500 uppercase tracking-wide whitespace-nowrap w-36 vertical-align-top">
        {label}
      </td>
      <td className={`py-3 text-sm font-semibold ${highlight ? "text-primary dark:text-blue-400" : "text-slate-800 dark:text-slate-200"}`}>
        {value}
      </td>
    </tr>
  );
}

/* ── Animated check circle ── */
function AnimatedCheck() {
  return (
    <svg viewBox="0 0 56 56" className="w-16 h-16" fill="none">
      <circle cx="28" cy="28" r="26" fill="currentColor" fillOpacity="0.08" className="text-emerald-500" />
      <circle
        cx="28" cy="28" r="26"
        stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
        className="text-emerald-500"
        style={{
          strokeDasharray: 163,
          strokeDashoffset: 163,
          animation: "drawCircle 0.65s ease forwards",
        }}
      />
      <polyline
        points="16,28 24,36 40,20"
        stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
        className="text-emerald-500"
        style={{
          strokeDasharray: 50,
          strokeDashoffset: 50,
          animation: "drawCheck 0.5s ease 0.6s forwards",
        }}
      />
      <style>{`
        @keyframes drawCircle { to { stroke-dashoffset: 0; } }
        @keyframes drawCheck  { to { stroke-dashoffset: 0; } }
      `}</style>
    </svg>
  );
}

/* ── Selected-date/time summarization ──
   A single checkout can carry tickets for different sessions/dates (e.g. a
   Day Pass for Oct 10 and a Festival Pass spanning Jun 5 - Jun 16 in the same
   cart), so the receipt shouldn't just print the festival's overall date
   range — it should reflect what was actually selected at checkout. */
type DateTimeEntry = { date: string; time?: string };

function summarizeSelections(tickets: SelectedTicket[]): DateTimeEntry[] {
  const map = new Map<string, DateTimeEntry>();
  for (const t of tickets) {
    const date = t.selectedDateLabel ?? t.selectedDate;
    if (!date) continue;
    const key = `${date}__${t.selectedFromTime ?? ""}`;
    if (!map.has(key)) map.set(key, { date, time: t.selectedFromTime });
  }
  return Array.from(map.values());
}

function selectedDatesLabel(tickets: SelectedTicket[], fallback: string): string {
  const entries = summarizeSelections(tickets);
  if (entries.length === 0) return fallback;
  const uniqueDates = Array.from(new Set(entries.map((e) => e.date)));
  return uniqueDates.join(" & ");
}

/* ── PDF generation via jsPDF (actual file download, not print) ── */
async function generatePDF(params: {
  fest: Festival;
  tickets: SelectedTicket[];
  userDetails: UserDetails;
  appliedCoupon: TicketCoupon | null;
  bookingRef: string;
  grandTotal: string;
  platformFee: number;
  protectionFee: number;
  discount: number;
  basePrice: number;
  purchaseDate: string;
  ticketProtection: boolean;
  symbol: string;
  protectionPct: number;
}) {
  const { fest, tickets, userDetails, appliedCoupon, bookingRef, grandTotal, discount, basePrice, purchaseDate, ticketProtection, symbol, protectionPct } = params;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const logo = await loadBrandLogo();
  const money = (n: number) => pdfMoney(symbol, n);
  const bannerDateLabel = selectedDatesLabel(tickets, fest.eventDate);
  const venueLine = fest.venueName ? `${fest.venueName}, ${fest.location}` : fest.location;
  const selectionEntries = summarizeSelections(tickets);
  const scheduleRows = selectionEntries.length > 0
    ? selectionEntries.map((e) => [
        e.date,
        e.time ? `${e.time}${fest.timezone ? ` (${fest.timezone})` : ""}` : "All Day",
        venueLine,
      ])
    : [[
        fest.eventDate,
        fest.fromTime && fest.toTime
          ? `${fest.fromTime} – ${fest.toTime}${fest.timezone ? ` (${fest.timezone})` : ""}`
          : "See festival schedule",
        venueLine,
      ]];

  const rows = tickets.map((t, idx) => [
    String(idx + 1),
    t.selectedDate
      ? `${t.name}\n${t.selectedDateLabel ?? t.selectedDate}${t.selectedFromTime ? ` · ${t.selectedFromTime}${t.selectedToTime ? `–${t.selectedToTime}` : ""}` : ""}`
      : t.name,
    String(t.quantity),
    money(t.price),
    money(t.price * t.quantity),
  ]);

  const summaryLines = [
    { label: "Tickets Subtotal", value: money(basePrice), tone: "default" as const },
    ...(appliedCoupon
      ? [{ label: `Coupon (${appliedCoupon.code})`, value: `-${money(discount)}`, tone: "discount" as const }]
      : []),
    ...(params.platformFee > 0
      ? [{ label: "BoxOfficeZone Fee", value: `+${money(params.platformFee)}`, tone: "muted" as const }]
      : []),
    ...(ticketProtection
      ? [{ label: `Ticket Protection (${protectionPct}%)`, value: `+${money(params.protectionFee)}`, tone: "muted" as const }]
      : []),
  ];

  const numericGrand = Number(String(grandTotal).replace(/[^0-9.-]/g, ""));
  renderExecutiveInvoicePdf(doc, autoTable, {
    logoData: logo,
    documentLabel: "Booking Confirmation",
    issuedDate: purchaseDate,
    heroTitle: fest.name,
    heroSubtitle: `${fest.location} · ${bannerDateLabel}`,
    statusLabel: "CONFIRMED",
    meta: [
      { label: "Booking Ref", value: bookingRef },
      { label: "Issued Date", value: purchaseDate },
      { label: "Tickets Count", value: String(tickets.reduce((s, t) => s + t.quantity, 0)) },
      { label: "Payment Status", value: "Online Verified" },
    ],
    parties: [
      {
        heading: "Attendee Information",
        name: userDetails.fullName,
        lines: [userDetails.email, userDetails.phone || null],
      },
      {
        heading: "Event Host & Venue",
        name: fest.name,
        lines: [venueLine, bannerDateLabel, "Ticketed via BoxOfficeZone"],
      },
    ],
    detailsTable: {
      sectionTitle: "Event Location & Schedule",
      head: ["Date", "Time", "Venue"],
      body: scheduleRows,
      align: ["left", "left", "left"],
    },
    itemsTable: {
      sectionTitle: "Tickets Purchased",
      head: ["#", "Ticket Type", "Qty", "Unit Price", "Subtotal"],
      body: rows,
      align: ["center", "left", "center", "right", "right"],
      columnWidths: { 0: 30, 2: 44, 3: 84, 4: 90 },
    },
    summaryLines,
    totalLabel: "Total Paid",
    totalValue: Number.isFinite(numericGrand) ? money(numericGrand) : `${symbol}${grandTotal}`,
    notesTitle: "Check-In & Entry Notes",
    notesBody: [
      `Payment processed via online gateway on ${purchaseDate}.`,
      "Present this document with a valid photo ID at the venue entrance.",
      `Booking Reference: ${bookingRef}.`,
    ],
    footerNote: "BoxOfficeZone · Official Booking Confirmation · Present with valid photo ID at entry.",
  });

  doc.save(`booking-${bookingRef}.pdf`);
}

export default function StepReceipt({
  fest,
  tickets,
  userDetails,
  appliedCoupon,
  payment,
  ticketProtection,
  protectionPct,
}: {
  fest: Festival;
  tickets: SelectedTicket[];
  userDetails: UserDetails;
  appliedCoupon: TicketCoupon | null;
  payment: TicketPayment;
  ticketProtection: boolean;
  // Admin-configured Ticket Protection rate (%) — see Finance → Protection
  // Fees. Display-only; the server already charged the real amount.
  protectionPct: number;
}) {
  const { bookingRef, exchangeRate } = payment;
  const symbol = payment.currency + " ";
  const { basePrice, discount, protectionFee, platformFee } = ticketSummary(tickets, appliedCoupon, ticketProtection, protectionPct, exchangeRate);
  const platformFeePct = tickets.find(t => t.absorbFees === false && t.feePct)?.feePct ?? 0;
  const grandTotal = payment.amount.toFixed(2);
  const purchaseDate = new Date().toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });

  return (
    <div role="status" className="space-y-6 animate-[fadeSlide_0.4s_ease_forwards]">
      {/* Success banner */}
      <div className="rounded-lg border border-emerald-200/60 dark:border-emerald-700/30 bg-gradient-to-br from-emerald-50 via-white to-teal-50/50 dark:from-emerald-950/20 dark:via-slate-900 dark:to-slate-900 px-6 py-8 text-center">
        <div className="flex flex-col items-center gap-4">
          <div className="p-3 rounded-full bg-emerald-500/10 ring-4 ring-emerald-500/15">
            <AnimatedCheck />
          </div>
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">
              Booking Confirmed
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Your tickets have been confirmed. A confirmation email has been sent to{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-300">{userDetails.email}</span>
            </p>
          </div>

          <div className="flex flex-col items-center gap-1 px-8 py-4 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-widest uppercase">
              Booking Reference
            </span>
            <span className="font-mono text-2xl font-black tracking-widest text-primary dark:text-blue-400">
              {bookingRef}
            </span>
          </div>

          {/* Download Receipt Button */}
          <button
            onClick={() =>
              generatePDF({ fest, tickets: tickets.map(t => ({ ...t, price: t.price * exchangeRate })), platformFee, protectionFee, userDetails, appliedCoupon, bookingRef, grandTotal, discount, basePrice, purchaseDate, ticketProtection, symbol, protectionPct })
            }
            id="btn-download-receipt"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-all duration-200 cursor-pointer shadow-sm active:scale-[0.98]"
          >
            <IconPrint /> Download Receipt (PDF)
          </button>
        </div>
      </div>

      {/* Receipt card */}
      <div className="receipt-pass glass rounded-lg overflow-hidden">
        {/* Header stripe */}
        <div
          className="px-5 py-4 flex items-center gap-4"
          style={{ background: "linear-gradient(135deg, var(--brand) 0%, #5522ad 100%)" }}
        >
          <div className="w-12 h-12 rounded-lg overflow-hidden bg-white/20 shrink-0">
            <img src={fest.logo} alt={fest.name} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-serif font-bold text-white leading-tight truncate">{fest.name}</h3>
            <p className="text-blue-200 text-xs mt-0.5">{selectedDatesLabel(tickets, fest.eventDate)} · {fest.location}</p>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-[10px] text-blue-200 uppercase tracking-wider">Tickets</div>
            <div className="text-white font-bold text-sm">
              {tickets.length === 1 ? tickets[0].name : `${tickets.length} Types (${tickets.reduce((acc, t) => acc + t.quantity, 0)} Pcs)`}
            </div>
          </div>
        </div>

        {/* Tear line */}
        <div className="relative flex items-center overflow-hidden">
          <div className="absolute -left-3 w-6 h-6 rounded-full bg-[var(--canvas)] z-10" />
          <div className="flex-1 border-t-2 border-dashed border-slate-200 dark:border-slate-700 mx-3" />
          <div className="absolute -right-3 w-6 h-6 rounded-full bg-[var(--canvas)] z-10" />
        </div>

        {/* Details table */}
        <div className="px-5 pb-5 pt-1">
          <table className="w-full">
            <tbody>
              <Row label="Attendee" value={userDetails.fullName} />
              <Row label="Email" value={userDetails.email} />
              {userDetails.phone && <Row label="Phone" value={userDetails.phone} />}

              <Row
                label="Tickets"
                value={
                  <div className="space-y-2">
                    {tickets.map((t) => (
                      <div key={t.id} className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 last:border-0 pb-2 last:pb-0">
                        <div>
                          <span className="font-bold text-slate-800 dark:text-slate-200">{t.name}</span>
                          <span className="text-slate-500 dark:text-slate-400 text-xs ml-1.5">x{t.quantity}</span>
                          {t.selectedDate && (
                            <p className="text-[11px] text-slate-450 dark:text-slate-500 font-normal">
                              {t.selectedDateLabel ?? t.selectedDate}
                              {t.selectedFromTime && ` · ${t.selectedFromTime}${t.selectedToTime ? `–${t.selectedToTime}` : ""}`}
                            </p>
                          )}
                        </div>
                        <span className="font-bold text-slate-750 dark:text-slate-300 ml-4">{symbol}{(t.price * t.quantity * exchangeRate).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                }
              />

              <Row label="Event Date" value={selectedDatesLabel(tickets, fest.eventDate)} />
              {fest.fromTime && fest.toTime ? (
                <Row label="Hours" value={`${fest.fromTime} – ${fest.toTime}${fest.timezone ? ` (${fest.timezone})` : ""}`} />
              ) : summarizeSelections(tickets).some((e) => e.time) ? (
                <Row
                  label="Hours"
                  value={summarizeSelections(tickets)
                    .filter((e) => e.time)
                    .map((e) => `${e.time}${fest.timezone ? ` (${fest.timezone})` : ""}`)
                    .join(" & ")}
                />
              ) : null}
              <Row label="Venue" value={fest.venueName ?? fest.location} />
              {platformFee > 0 && (
                <Row label={`BoxOfficeZone ${platformFeePct}%`} value={`+${symbol}${platformFee.toFixed(2)}`} />
              )}
              {ticketProtection && (
                <Row label={`Ticket Protection (${protectionPct}%)`} value={`+${symbol}${protectionFee.toFixed(2)}`} />
              )}
              {appliedCoupon && <Row label={appliedCoupon.code} value={`-${symbol}${discount.toFixed(2)}`} />}
              <Row label="Amount Paid" value={`${symbol}${grandTotal}`} highlight />
              <Row label="Purchase Date" value={purchaseDate} />
            </tbody>
          </table>
        </div>
      </div>

      {/* Status note */}
      <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-500">
        <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0">
          <IconCheck />
        </div>
        Keep your booking reference <span className="font-mono font-black text-primary dark:text-blue-400 mx-1">{bookingRef}</span> and present a valid photo ID at the venue entrance.
      </div>

      {/* Actions */}
      <div className="flex justify-center pt-2">
        <Link
          href="/festivals"
          id="btn-browse-more"
          className="w-full sm:w-auto min-w-[280px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg text-sm font-bold btn-red text-white shadow-md shadow-primary/20 transition-all duration-200 text-center"
        >
          <IconGlobe /> Browse More Festivals
        </Link>
      </div>
    </div>
  );
}
