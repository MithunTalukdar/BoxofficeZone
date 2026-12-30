"use client";

import { useState, useEffect } from "react";
import type { OrgNavSection } from "./types";
import { SkeletonList } from "./Skeleton";
import { type Attendee, formatEventSchedule } from "./attendees/types";
import Pagination, { PAGE_SIZE_OPTIONS } from "./attendees/Pagination";
import { downloadInvoice, type InvoiceParams } from "./attendees/invoice";
import CheckInModal from "./attendees/CheckInModal";
import AttendeeDetailPage from "./attendees/AttendeeDetailPage";
import RefundModal from "./attendees/RefundModal";
import RowMenu from "./attendees/RowMenu";
import ConfirmModal from "./attendees/ConfirmModal";
import { exportWorkbook } from "@/lib/xlsx-export";
import { formatMoney } from "@/lib/currency";
import { useOrganizerTransactions, buildPayouts, getPayoutSummary, parseAmount } from "./orgTransactionsShared";

export const TICKET_CANCELLATIONS_UPDATED_EVENT = "ticketCancellationsUpdated";

interface Props { onNavigate: (section: OrgNavSection) => void; canEditEmailSettings?: boolean; }

interface TicketRow {
  id: string; name: string; type?: string; price: string; priceValue: number; sold: number; available: number; total: number; status: string; date: string;
  time?: string; place?: string; visibility?: "Public" | "Draft" | "Private"; refundedTickets?: number; cancelledTickets?: number;
}

const TICKET_VISIBILITY_FILTERS = ["All", "Public", "Draft", "Private"] as const;
const TICKET_VISIBILITY_BADGE: Record<string, string> = {
  Public: "bg-[#1cac78]/10 text-[#1cac78]",
  Draft: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  Private: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
};
const yearOf = (date: string) => /(\d{4})/.exec(date)?.[1] ?? null;
interface OrderRow { id: string; buyer: string; email: string; ticket: string; qty: number; total: string; totalValue: number; grossValue: number; refunded: boolean; date: string; status: string; }

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "Confirmed"
      ? "bg-[#1cac78]/10 text-[#1cac78]"
      : status === "Partially Refunded"
      ? "bg-amber-500/10 text-amber-500"
      : "bg-[#e22635]/10 text-[#e22635]";
  return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${cls}`}>{status}</span>;
}

function CancellationBadge({ status, awaitingAdmin }: { status: "Pending" | "Rejected" | null; awaitingAdmin?: boolean }) {
  if (!status) return null;
  if (status === "Pending" && awaitingAdmin) {
    return (
      <span className="text-[9px] font-black px-2 py-0.5 rounded-full whitespace-nowrap mt-1 inline-block bg-primary/10 text-accent">
        Awaiting Admin Approval
      </span>
    );
  }
  const cls = status === "Pending" ? "bg-amber-500/10 text-amber-500 animate-pulse" : "bg-slate-200/60 dark:bg-slate-800 text-slate-400";
  return (
    <span className={`text-[9px] font-black px-2 py-0.5 rounded-full whitespace-nowrap mt-1 inline-block ${cls}`}>
      {status === "Pending" ? "Cancellation Requested" : "Request Declined"}
    </span>
  );
}

// Radial "sell-through" gauge — plain SVG (no chart library in this project),
// rotated -90deg so the stroke starts at 12 o'clock like a normal progress ring.
function DonutGauge({ percent, size = 132, strokeWidth = 12 }: { percent: number; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = circumference * (1 - clamped / 100);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id="ticketGaugeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0177cf" />
            <stop offset="100%" stopColor="#1cac78" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={strokeWidth} className="stroke-slate-100 dark:stroke-slate-800/70" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#ticketGaugeGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{clamped}%</span>
        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Sold</span>
      </div>
    </div>
  );
}

// Icon chips for the top stat row — kept as one small lookup instead of
// four near-identical inline <svg> blocks.
const STAT_ICONS = {
  ticket: (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M2 9a3 3 0 010 6v2a2 2 0 002 2h16a2 2 0 002-2v-2a3 3 0 010-6V7a2 2 0 00-2-2H4a2 2 0 00-2 2v2z" /><path strokeLinecap="round" strokeLinejoin="round" d="M13 5v2m0 4v2m0 4v2" /></svg>
  ),
  seat: (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 12V7a3 3 0 013-3h8a3 3 0 013 3v5m-14 0a2 2 0 00-2 2v3a1 1 0 001 1h1m14-6a2 2 0 012 2v3a1 1 0 01-1 1h-1m-14 0v3m14-3v3M7 18h10" /></svg>
  ),
  dollar: (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .672-3 1.5S10.343 11 12 11s3 .672 3 1.5-1.343 1.5-3 1.5m0-6V6m0 8v2m0-10c1.11 0 2.08.402 2.599 1M9.401 15c.52.598 1.488 1 2.599 1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
  ),
  receipt: (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 14l2 2 4-4m5 6V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l3-2 2.5 2 2.5-2 2.5 2 2.5-2 3 2z" /></svg>
  ),
  layers: (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4l8 4-8 4-8-4 8-4zm-8 8l8 4 8-4M4 16l8 4 8-4" /></svg>
  ),
};

type OrderFilterId = "all" | "pending" | "confirmed" | "new" | "cancel_request" | "refunded" | "partial" | "cancelled";
const ORDER_FILTERS: { id: OrderFilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "new", label: "New" },
  { id: "cancel_request", label: "Cancel Request" },
  { id: "refunded", label: "Refunded" },
  { id: "partial", label: "Partially Refunded" },
  { id: "cancelled", label: "Cancelled" },
];

type TimeRangeId = "all" | "today" | "7d" | "30d" | "month" | "custom";
const TIME_RANGES: { id: TimeRangeId; label: string }[] = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "month", label: "This Month" },
  { id: "custom", label: "Custom Range" },
];

// An order placed in the last 48 hours counts as "New".
const NEW_ORDER_WINDOW_MS = 48 * 60 * 60 * 1000;

// Awaiting the organizer's own decision on a buyer's cancellation request.
const isCancelRequest = (a: Attendee) => a.cancellationStatus === "Pending" && a.refundRequestStatus !== "pending_admin";
// Organizer already approved a cancellation — now waiting on admin.
const isPendingAdmin = (a: Attendee) => a.cancellationStatus === "Pending" && a.refundRequestStatus === "pending_admin";

// Ticket-type dates/times are free text (sometimes a range) — show one date, one time.
function eventDateOnly(a: Attendee) {
  const raw = a.ticketDate?.split(/\s+to\s+/i)[0]?.trim();
  if (!raw) return "—";
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? raw : parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function OrgMyTicketsPanel({ onNavigate, canEditEmailSettings = true }: Props) {
  const { transactions } = useOrganizerTransactions();
  const [activeTab, setActiveTab] = useState<"insights" | "orders" | "tickets" | "email">("insights");
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  // The festival's own currency — every ticket amount on this page is shown in it.
  const [currency, setCurrency] = useState("USD");
  // Payout math is in USD; this converts it to the festival currency for display.
  // null means the FX rate could not be verified — show USD instead of a fake 1:1 rate.
  const [usdRate, setUsdRate] = useState<number | null>(1);
  const payoutCurrency = usdRate === null ? "USD" : currency;
  const payoutFx = usdRate ?? 1;
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);

  const [checkInTarget, setCheckInTarget] = useState<Attendee | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [refundTarget, setRefundTarget] = useState<Attendee | null>(null);
  const [refundMode, setRefundMode] = useState<"manual" | "approve">("manual");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState<OrderFilterId>("all");
  const [timeRange, setTimeRange] = useState<TimeRangeId>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0]);
  // Ticket Types tab: search, year + visibility filters, pagination.
  const [ticketSearch, setTicketSearch] = useState("");
  const [ticketYear, setTicketYear] = useState("All");
  const [ticketVisibility, setTicketVisibility] = useState<(typeof TICKET_VISIBILITY_FILTERS)[number]>("All");
  const [ticketPage, setTicketPage] = useState(1);
  const [ticketPageSize, setTicketPageSize] = useState(50);
  const [festivalName, setFestivalName] = useState("");
  const [festivalLocation, setFestivalLocation] = useState("");
  const [archivedTickets, setArchivedTickets] = useState<{ id: string; name: string; price: string; sold: number; total: number }[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [downloadingTicketId, setDownloadingTicketId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Attendee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Attendee | null>(null);
  const [actionError, setActionError] = useState("");

  const [emailSettings, setEmailSettings] = useState<{ reminder1Week: boolean; reminder1Day: boolean; postEventThankYou: boolean } | null>(null);

  const loadEmailSettings = async () => {
    if (!canEditEmailSettings) return;
    const res = await fetch("/api/v1/organizer/ticket-email-settings");
    if (!res.ok) return;
    const json = await res.json().catch(() => null);
    if (json?.data) setEmailSettings(json.data);
  };

  const toggleEmailSetting = async (key: "reminder1Week" | "reminder1Day" | "postEventThankYou") => {
    if (!emailSettings || !canEditEmailSettings) return;
    const prev = emailSettings;
    const next = { ...emailSettings, [key]: !emailSettings[key] };
    setEmailSettings(next);
    setActionError("");
    try {
      const res = await fetch("/api/v1/organizer/ticket-email-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: next[key] }),
      });
      if (!res.ok) {
        setEmailSettings(prev);
        setActionError("Couldn't update email settings. Please try again.");
      }
    } catch {
      setEmailSettings(prev);
      setActionError("Couldn't update email settings. Please try again.");
    }
  };

  const loadTickets = async () => {
    const res = await fetch("/api/v1/organizer/tickets");
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      setActionError(json?.error?.message ?? "Couldn't load tickets. Please refresh.");
      return;
    }
    const json = await res.json().catch(() => null);
    setTickets(json?.data?.tickets ?? []);
    setOrders(json?.data?.orders ?? []);
    if (json?.data?.currency) setCurrency(json.data.currency);
    setFestivalName(json?.data?.festivalName ?? "");
    setFestivalLocation(json?.data?.festivalLocation ?? "");
    setArchivedTickets(json?.data?.archivedTickets ?? []);
    setUsdRate(typeof json?.data?.usdRate === "number" ? json.data.usdRate : null);
  };

  const loadAttendees = async () => {
    const res = await fetch("/api/v1/organizer/tickets/attendees");
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      setActionError(json?.error?.message ?? "Couldn't load attendees. Please refresh.");
      return;
    }
    const json = await res.json().catch(() => null);
    setAttendees(json?.data?.attendees ?? []);
  };

  useEffect(() => {
    (async () => {
      await Promise.all([loadTickets(), loadAttendees(), loadEmailSettings()]);
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canEditEmailSettings]);

  const handleCheckIn = async (id: string, checkedInCount: number) => {
    const res = await fetch(`/api/v1/organizer/tickets/attendees/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "checkin", checkedInCount }),
    });
    if (res.ok) {
      setAttendees((prev) => prev.map((a) => (a.id === id ? { ...a, checkedInCount } : a)));
    }
  };

  const handleQuickCheckIn = (a: Attendee) => {
    if (a.quantity > 1) {
      setCheckInTarget(a);
      return;
    }
    handleCheckIn(a.id, a.checkedInCount >= a.quantity ? 0 : a.quantity);
  };

  const handleRefund = async (a: Attendee, type: "full" | "partial", quantity?: number) => {
    const res = await fetch(`/api/v1/organizer/tickets/attendees/${a.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "refund", type, quantity }),
    });
    if (!res.ok) throw new Error("refund failed");
    await Promise.all([loadTickets(), loadAttendees()]);
  };

  const handleApproveCancellation = async (a: Attendee) => {
    const res = await fetch(`/api/v1/organizer/tickets/attendees/${a.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "approve_cancellation" }),
    });
    if (!res.ok) throw new Error("approve failed");
    await Promise.all([loadTickets(), loadAttendees()]);
    window.dispatchEvent(new Event(TICKET_CANCELLATIONS_UPDATED_EVENT));
  };

  const confirmRejectCancellation = async () => {
    if (!rejectTarget) return;
    const a = rejectTarget;
    setRejectTarget(null);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/organizer/tickets/attendees/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject_cancellation" }),
      });
      if (res.ok) {
        await Promise.all([loadTickets(), loadAttendees()]);
        window.dispatchEvent(new Event(TICKET_CANCELLATIONS_UPDATED_EVENT));
      } else {
        // Previously failed silently — the confirm dialog just closed with
        // no visible change (e.g. the request was already reviewed by the
        // time this fires), reading as if the click did nothing. Refresh
        // so the row reflects whatever actually happened, and say why.
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Couldn't decline this request — it may have already been reviewed.");
        await loadAttendees();
      }
    } catch {
      setActionError("Couldn't decline this request. Please try again.");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const a = deleteTarget;
    setDeleteTarget(null);
    const res = await fetch(`/api/v1/organizer/tickets/attendees/${a.id}`, { method: "DELETE" });
    if (res.ok) {
      setAttendees((prev) => prev.filter((x) => x.id !== a.id));
      if (detailsId === a.id) setDetailsId(null);
      await loadTickets();
    }
  };

  const detailsTarget = detailsId ? attendees.find((a) => a.id === detailsId) ?? null : null;

  const totalSold = tickets.reduce((a, t) => a + t.sold, 0);
  const totalAvailable = tickets.reduce((a, t) => a + t.available, 0);
  // Gross = what was sold (after discounts, before refunds); net = what's still
  // earned once refunded tickets are taken out. Refunds are a plain count of
  // orders that have had a refund, not a money figure.
  const totalGross = orders.reduce((a, o) => a + o.grossValue, 0);
  const totalNet = orders.reduce((a, o) => a + o.totalValue, 0);
  const totalRefunds = orders.filter((o) => o.refunded).length;
  const totalCapacity = totalSold + totalAvailable;
  const sellThroughPct = totalCapacity ? Math.round((totalSold / totalCapacity) * 100) : 0;
  const sortedTickets = [...tickets].sort((a, b) => b.sold - a.sold);

  const handleDownloadSalesReport = () => {
    exportWorkbook(`boxofficezone-sales-report-${new Date().toISOString().slice(0, 10)}.xlsx`, [
      {
        name: "Ticket Types",
        rows: tickets.map((t) => ({
          Name: t.name,
          Price: t.price,
          Sold: t.sold,
          Available: t.available,
          Total: t.total,
          Status: t.status,
          Date: t.date,
        })),
      },
      {
        name: "Orders",
        rows: attendees.map((a) => ({
          "Booking Ref": a.bookingRef,
          "Buyer Name": a.buyerName,
          Email: a.buyerEmail,
          Phone: a.buyerPhone ?? "",
          "Ticket Type": a.ticketType,
          Quantity: a.quantity,
          "Unit Price": a.unitPrice,
          Total: a.total,
          Currency: a.currency,
          Status: a.status,
          "Payment Method": a.paymentMethod ?? "",
          "Discount Code": a.discountCode ?? "",
          "Discount Amount": a.discountAmount ?? "",
          Date: a.date,
        })),
      },
    ]);
  };

  const ticketSalesTxns = transactions.filter((t) => t.type === "Ticket Sales");
  const payoutSummary = getPayoutSummary(ticketSalesTxns);

  const handleDownloadPayoutReport = () => {
    // threshold 0 so every ticket-sale transaction appears in the report, unlike the
    // Payouts tab's live view which withholds sub-$100 buckets as "pending"
    const { payouts, pendingBalance } = buildPayouts(ticketSalesTxns, "monthly", 0, true);
    exportWorkbook(`boxofficezone-payout-report-${new Date().toISOString().slice(0, 10)}.xlsx`, [
      {
        name: "Payout Summary",
        rows: [
          ...payouts.map((p) => {
            const summary = getPayoutSummary(p.transactions);
            return {
              Period: p.label,
              "Payout Date": p.date,
              // This is an accrual estimate, not a confirmed payout — see the
              // Payouts tab's real Payout History for actual method/status.
              Status: `${p.status} (Estimate)`,
              "Gross Revenue": Math.round(summary.grossRevenue * payoutFx * 100) / 100,
              Commission: Math.round(summary.commission * payoutFx * 100) / 100,
              "Net Payout": Math.round(summary.netPayout * payoutFx * 100) / 100,
              Currency: payoutCurrency,
            };
          }),
          { Period: "Pending Balance", "Payout Date": "", Status: "Pending", "Gross Revenue": "", Commission: "", "Net Payout": Math.round(pendingBalance * payoutFx * 100) / 100, Currency: payoutCurrency },
        ],
      },
      {
        name: "Transactions",
        rows: payouts.flatMap((p) =>
          p.transactions.map((t) => ({
            "Payout Period": p.label,
            Date: t.date,
            Project: t.project,
            Amount: Math.round(parseAmount(t.amount) * payoutFx * 100) / 100,
            Currency: payoutCurrency,
            Status: t.status,
          }))
        ),
      },
    ]);
  };

  const newCancellationCount = attendees.filter(isCancelRequest).length;

  const filteredTickets = tickets.filter((t) => {
    if (ticketVisibility !== "All" && t.visibility !== ticketVisibility) return false;
    if (ticketYear !== "All" && yearOf(t.date) !== ticketYear) return false;
    const q = ticketSearch.trim().toLowerCase();
    if (!q) return true;
    return [t.name, t.type, t.price, String(t.priceValue), t.time, t.place, t.date]
      .some((v) => (v ?? "").toLowerCase().includes(q));
  });
  const ticketPageCount = Math.max(1, Math.ceil(filteredTickets.length / ticketPageSize));
  const activeTicketPage = Math.min(ticketPage, ticketPageCount);
  const pagedTickets = filteredTickets.slice((activeTicketPage - 1) * ticketPageSize, activeTicketPage * ticketPageSize);

  const inTimeRange = (a: Attendee) => {
    if (timeRange === "all") return true;
    const t = new Date(a.createdAt).getTime();
    const now = new Date();
    if (timeRange === "today") return t >= new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (timeRange === "7d") return t >= now.getTime() - 7 * 86400000;
    if (timeRange === "30d") return t >= now.getTime() - 30 * 86400000;
    if (timeRange === "month") return t >= new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const from = customFrom ? new Date(`${customFrom}T00:00:00`).getTime() : -Infinity;
    const to = customTo ? new Date(`${customTo}T23:59:59.999`).getTime() : Infinity;
    return t >= from && t <= to;
  };

  const collectionLabel = (a: Attendee) => (a.source === "manual" ? "Box Office" : "Online");

  const filteredAttendees = attendees
    .filter((a) => {
      if (orderFilter === "pending") return isPendingAdmin(a);
      if (orderFilter === "confirmed") return a.status === "Confirmed";
      if (orderFilter === "new") return new Date().getTime() - new Date(a.createdAt).getTime() <= NEW_ORDER_WINDOW_MS;
      if (orderFilter === "cancel_request") return isCancelRequest(a);
      if (orderFilter === "refunded") return a.status === "Refunded" && !a.cancelled;
      if (orderFilter === "partial") return a.status === "Partially Refunded";
      if (orderFilter === "cancelled") return a.cancelled;
      return true;
    })
    .filter(inTimeRange)
    .filter((a) => {
      const q = orderSearch.trim().toLowerCase();
      if (!q) return true;
      return [a.buyerName, a.buyerEmail, a.buyerPhone ?? "", a.bookingRef, a.ticketType, collectionLabel(a), a.venueName ?? ""]
        .some((v) => v.toLowerCase().includes(q));
    });

  const pageCount = Math.max(1, Math.ceil(filteredAttendees.length / pageSize));
  const activePage = Math.min(page, pageCount);
  const pagedAttendees = filteredAttendees.slice((activePage - 1) * pageSize, activePage * pageSize);

  const invoiceParamsFor = (a: Attendee): InvoiceParams => ({
    festivalName,
    festivalLocation,
    bookingRef: a.bookingRef,
    buyerName: a.buyerName,
    buyerEmail: a.buyerEmail,
    buyerPhone: a.buyerPhone,
    ticketTypeName: a.ticketType,
    quantity: a.quantity,
    unitPrice: Number(a.unitPrice.replace(/[^0-9.]/g, "")),
    total: Number(a.total.replace(/[^0-9.]/g, "")),
    currency: a.currency,
    paymentMethod: a.paymentMethod,
    issuedAt: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    eventInfo: [a.venueName, formatEventSchedule(a) !== "—" ? formatEventSchedule(a) : null].filter(Boolean).join(" · ") || null,
  });

  const handleDownloadTicket = async (a: Attendee) => {
    setDownloadingTicketId(a.id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/organizer/tickets/attendees/${a.id}/ticket`);
      if (!res.ok) { setActionError("Couldn't download this ticket."); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ticket-${a.bookingRef}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingTicketId(null);
    }
  };

  return (
    <>
    {detailsTarget ? (
      <AttendeeDetailPage
        attendee={detailsTarget}
        onBack={() => setDetailsId(null)}
        onCheckIn={() => handleQuickCheckIn(detailsTarget)}
        onRefund={() => { setRefundMode("manual"); setRefundTarget(detailsTarget); }}
        onApproveCancellation={() => { setRefundMode("approve"); setRefundTarget(detailsTarget); }}
        onRejectCancellation={() => setRejectTarget(detailsTarget)}
        onDelete={() => setDeleteTarget(detailsTarget)}
      />
    ) : (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">My Tickets</h2>
            <p className="text-sm text-slate-400 mt-0.5">Create, manage, and track your festival tickets</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadSalesReport}
              disabled={tickets.length === 0 && attendees.length === 0}
              className="btn-ghost text-xs px-4 py-2.5 flex items-center gap-1.5 disabled:opacity-50"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" /></svg>
              Download Report
            </button>
            <button onClick={() => setShowArchived(true)} className="btn-ghost text-xs px-4 py-2.5 flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>
              Archived{archivedTickets.length > 0 ? ` (${archivedTickets.length})` : ""}
            </button>
            <button onClick={() => onNavigate("manage-tickets")} className="btn-red text-xs px-4 py-2.5 flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
              Create Ticket
            </button>
          </div>
        </div>

        {actionError && (
          <div className="mb-4 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold">
            <span>{actionError}</span>
            <button onClick={() => setActionError("")} className="shrink-0 hover:text-red-800 dark:hover:text-red-300">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        )}

        {/* Section cards — coloured card + icon, same look as the Ticket Email Setup cards.
            "Manage Attendees" is its own page, so that card navigates instead of switching tabs. */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${canEditEmailSettings ? "lg:grid-cols-5" : "lg:grid-cols-4"} gap-3 mb-6`}>
          {([
            {
              id: "insights" as const, label: "Insights & Summary", desc: "Sales, revenue and payout overview", badge: null,
              icon: "M9 17V9m6 8V5M3 3v18h18",
              accent: "from-primary/10 to-primary/5 border-primary/20", activeAccent: "from-primary/20 to-primary/10 border-primary/50",
              iconBg: "bg-primary/10 text-accent", activeIconBg: "bg-primary text-white",
            },
            {
              id: "orders" as const, label: "Ticket Orders", desc: "Every order, refund and cancellation", badge: `${attendees.length} orders`,
              icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
              accent: "from-emerald-500/10 to-emerald-500/5 border-emerald-500/20", activeAccent: "from-emerald-500/20 to-emerald-500/10 border-emerald-500/50",
              iconBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", activeIconBg: "bg-emerald-500 text-white",
            },
            {
              id: "tickets" as const, label: "Ticket Types", desc: "Create and manage what you sell", badge: `${tickets.length} types`,
              icon: "M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z",
              accent: "from-violet-500/10 to-violet-500/5 border-violet-500/20", activeAccent: "from-violet-500/20 to-violet-500/10 border-violet-500/50",
              iconBg: "bg-violet-500/10 text-violet-600 dark:text-violet-400", activeIconBg: "bg-violet-500 text-white",
            },
            {
              id: "attendees" as const, label: "Manage Attendees", desc: "Check people in and manage their orders", badge: `${attendees.length} attendees`,
              icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zM9 12l2 2 4-4",
              accent: "from-amber-500/10 to-amber-500/5 border-amber-500/20", activeAccent: "from-amber-500/20 to-amber-500/10 border-amber-500/50",
              iconBg: "bg-amber-500/10 text-amber-600 dark:text-amber-400", activeIconBg: "bg-amber-500 text-white",
            },
            {
              id: "email" as const, label: "Settings", desc: "Event reminders and thank-you emails", badge: null,
              icon: "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z",
              accent: "from-rose-500/10 to-rose-500/5 border-rose-500/20", activeAccent: "from-rose-500/20 to-rose-500/10 border-rose-500/50",
              iconBg: "bg-rose-500/10 text-rose-600 dark:text-rose-400", activeIconBg: "bg-rose-500 text-white",
            },
          ]).filter((card) => canEditEmailSettings || card.id !== "email").map((card) => {
            const isActive = card.id !== "attendees" && activeTab === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => (card.id === "attendees" ? onNavigate("manage-attendees") : setActiveTab(card.id))}
                className={`relative flex flex-col items-start gap-2.5 p-4 rounded-lg border bg-gradient-to-br text-left transition-all duration-200 w-full ${
                  isActive ? card.activeAccent + " shadow-md" : card.accent + " hover:shadow-sm hover:scale-[1.01]"
                }`}
              >
                <div className="flex items-center gap-3 w-full pr-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${isActive ? card.activeIconBg : card.iconBg}`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d={card.icon} /></svg>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    <p className={`text-sm font-black ${isActive ? "text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-300"}`}>{card.label}</p>
                    {card.badge && (
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full whitespace-nowrap ${isActive ? "bg-white/30 text-slate-800 dark:text-white" : "bg-slate-200/80 dark:bg-slate-700/80 text-slate-500 dark:text-slate-400"}`}>{card.badge}</span>
                    )}
                  </div>
                </div>
                <p className={`text-[11px] leading-relaxed ${isActive ? "text-slate-600 dark:text-slate-300" : "text-slate-400"}`}>{card.desc}</p>
                {card.id === "attendees" && (
                  <svg className="absolute top-3.5 right-3.5 w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
                )}
                {isActive && <div className="absolute top-3.5 right-3.5 w-2 h-2 rounded-full bg-current opacity-60" />}
              </button>
            );
          })}
        </div>

        {/* Insights & Summary Tab */}
        {activeTab === "insights" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
              {[
                { label: "Total Sold", value: totalSold.toLocaleString(), color: "text-[#1cac78]", bg: "bg-[#1cac78]/10", icon: STAT_ICONS.ticket },
                { label: "Available", value: totalAvailable.toLocaleString(), color: "text-accent", bg: "bg-primary/10", icon: STAT_ICONS.seat },
                { label: "Total Gross Sale", value: formatMoney(totalGross, currency), color: "text-amber-500", bg: "bg-amber-500/10", icon: STAT_ICONS.dollar },
                { label: "Total Net Sale", value: formatMoney(totalNet, currency), color: "text-violet-500", bg: "bg-violet-500/10", icon: STAT_ICONS.receipt },
                { label: "Total Refund", value: totalRefunds.toLocaleString(), color: "text-[#e22635]", bg: "bg-[#e22635]/10", icon: STAT_ICONS.layers },
              ].map(s => (
                <div key={s.label} className="glass rounded-xl p-4">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${s.bg} ${s.color}`}>{s.icon}</div>
                  <p className={`text-xl font-extrabold ${s.color}`}>{s.value}</p>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
            <button
              onClick={handleDownloadSalesReport}
              disabled={tickets.length === 0 && attendees.length === 0}
              className="btn-ghost text-xs px-3 py-1.5 flex items-center gap-1.5 self-start disabled:opacity-50"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" /></svg>
              Download Sales Report
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
              <div className="glass rounded-xl p-5 lg:col-span-2 flex flex-col items-center justify-center text-center">
                <h4 className="text-xs font-bold text-slate-800 dark:text-white mb-4 self-start">Ticket Sell-Through</h4>
                {totalCapacity === 0 ? (
                  <p className="text-xs text-slate-400 py-8">No tickets yet.</p>
                ) : (
                  <>
                    <DonutGauge percent={sellThroughPct} />
                    <div className="flex items-center gap-4 mt-5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-gradient-to-br from-primary to-[#1cac78]" />
                        <span className="text-[10px] font-bold text-slate-500">{totalSold.toLocaleString()} sold</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-slate-200 dark:bg-slate-700" />
                        <span className="text-[10px] font-bold text-slate-500">{totalAvailable.toLocaleString()} left</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="glass rounded-xl p-5 lg:col-span-3">
                <h4 className="text-xs font-bold text-slate-800 dark:text-white mb-4">Sales by Ticket Type</h4>
                <div className="space-y-4">
                  {tickets.length === 0 && <p className="text-xs text-slate-400">No ticket types yet.</p>}
                  {sortedTickets.map((t, i) => {
                    const pct = totalSold ? (t.sold / totalSold) * 100 : 0;
                    const revenue = t.sold * t.priceValue;
                    return (
                      <div key={t.id} className="flex items-center gap-3">
                        <span className="shrink-0 w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-[9px] font-black text-slate-500 flex items-center justify-center">{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{t.name}</p>
                            <p className="text-[10px] font-bold text-slate-400 shrink-0">{t.sold} sold · {formatMoney(revenue, currency)}</p>
                          </div>
                          <div className="h-1.5 bg-slate-100 dark:bg-slate-800/60 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-primary to-[#1cac78] rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="glass rounded-xl p-5">
              <h4 className="text-xs font-bold text-slate-800 dark:text-white mb-1">Payout Breakdown</h4>
              <p className="text-[11px] text-slate-400 mb-4">
                Box Office collections (Cash / Online / Free) are not included in the payout calculation. Only payments received through online checkout are eligible for payout.
              </p>
              {payoutSummary.grossRevenue === 0 ? (
                <p className="text-xs text-slate-400">No ticket sales yet.</p>
              ) : (
                <>
                  <div className="flex h-3 rounded-full overflow-hidden mb-5 bg-slate-100 dark:bg-slate-800/60">
                    <div className="h-full bg-gradient-to-r from-primary to-[#1cac78]" style={{ width: `${(payoutSummary.netPayout / payoutSummary.grossRevenue) * 100}%` }} />
                    <div className="h-full bg-[#e22635]/70" style={{ width: `${(payoutSummary.commission / payoutSummary.grossRevenue) * 100}%` }} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-lg p-4 text-center bg-slate-50/60 dark:bg-slate-900/30">
                      <p className="text-xl font-extrabold text-slate-700 dark:text-slate-200">{formatMoney(payoutSummary.grossRevenue * payoutFx, payoutCurrency)}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">Gross Revenue</p>
                    </div>
                    <div className="rounded-lg p-4 text-center bg-slate-50/60 dark:bg-slate-900/30">
                      <p className="text-xl font-extrabold text-[#e22635]">-{formatMoney(payoutSummary.commission * payoutFx, payoutCurrency)}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">BoxOfficeZone Fee</p>
                    </div>
                    <div className="rounded-lg p-4 text-center bg-slate-50/60 dark:bg-slate-900/30">
                      <p className="text-xl font-extrabold text-accent">{formatMoney(payoutSummary.netPayout * payoutFx, payoutCurrency)}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">Net Payout</p>
                    </div>
                  </div>
                  {usdRate === null && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-3">
                      Exchange rates are temporarily unavailable — payout estimates are shown in USD.
                    </p>
                  )}
                </>
              )}
            </div>

            <button
              onClick={handleDownloadPayoutReport}
              disabled={ticketSalesTxns.length === 0}
              className="btn-ghost text-xs px-3 py-1.5 flex items-center gap-1.5 self-start disabled:opacity-50"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" /></svg>
              Download Payout Report
            </button>
          </div>
        )}

        {/* Tickets Tab */}
        {activeTab === "tickets" && (
          <div className="space-y-3">
            {/* Search + year / visibility filters */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  value={ticketSearch}
                  onChange={(e) => { setTicketSearch(e.target.value); setTicketPage(1); }}
                  placeholder="Search by ticket name, type, price, event time or place…"
                  className="w-full pl-9 pr-3 py-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 placeholder:text-slate-400 focus:outline-none focus:border-primary/50"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] shrink-0">
                  <span className="text-slate-400">Year:</span>
                  <span className="font-bold text-accent">{ticketYear}</span>
                  <svg className="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  <select
                    aria-label="Year"
                    value={ticketYear}
                    onChange={(e) => { setTicketYear(e.target.value); setTicketPage(1); }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  >
                    {["All", ...Array.from(new Set(tickets.map((t) => yearOf(t.date)).filter((y): y is string => !!y))).sort()].map((y) => (
                      <option key={y} value={y}>{y === "All" ? "All Years" : y}</option>
                    ))}
                  </select>
                </label>
                {TICKET_VISIBILITY_FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => { setTicketVisibility(f); setTicketPage(1); }}
                    className={`text-[11px] font-bold px-4 py-2 rounded-lg whitespace-nowrap transition-all ${
                      ticketVisibility === f
                        ? "bg-primary text-white"
                        : "bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {loading && <SkeletonList rows={3} />}
            {!loading && tickets.length === 0 && <p className="text-sm text-slate-400 text-center py-8">No ticket types yet. Create one to get started.</p>}
            {!loading && tickets.length > 0 && filteredTickets.length === 0 && <p className="text-sm text-slate-400 text-center py-8">No ticket types match your search/filter.</p>}
            {pagedTickets.map(t => (
              <div key={t.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/20 hover:border-primary/25 transition-all">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${t.status === "Sold Out" ? "bg-[#e22635]/10" : "bg-primary/10"}`}>
                    <svg className={`w-5 h-5 ${t.status === "Sold Out" ? "text-[#e22635]" : "text-accent"}`} fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" /></svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="text-sm font-bold text-slate-800 dark:text-white">{t.name}</p>
                      <span className="text-sm font-extrabold text-[#1cac78]">{t.price}</span>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${t.status === "Sold Out" ? "bg-[#e22635]/10 text-[#e22635]" : "bg-[#1cac78]/10 text-[#1cac78]"}`}>{t.status}</span>
                      {t.visibility && (
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${TICKET_VISIBILITY_BADGE[t.visibility] ?? ""}`}>{t.visibility}</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
                      <span>Sold: <strong className="text-slate-600 dark:text-slate-300">{t.sold}/{t.total}</strong></span>
                      <span className="w-px h-3 bg-slate-200 dark:bg-slate-700" />
                      <span>Refunded: <strong className="text-slate-600 dark:text-slate-300">{t.refundedTickets ?? 0}</strong></span>
                      <span className="w-px h-3 bg-slate-200 dark:bg-slate-700" />
                      <span>Cancelled: <strong className="text-slate-600 dark:text-slate-300">{t.cancelledTickets ?? 0}</strong></span>
                      <span className="w-px h-3 bg-slate-200 dark:bg-slate-700" />
                      <span>Date: <strong className="text-slate-600 dark:text-slate-300">{t.date || "—"}</strong></span>
                      {t.time && (
                        <>
                          <span className="w-px h-3 bg-slate-200 dark:bg-slate-700" />
                          <span>Time: <strong className="text-slate-600 dark:text-slate-300">{t.time}</strong></span>
                        </>
                      )}
                      {t.place && (
                        <>
                          <span className="w-px h-3 bg-slate-200 dark:bg-slate-700" />
                          <span>Place: <strong className="text-slate-600 dark:text-slate-300">{t.place}</strong></span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 ml-4">
                  <div className="w-24 h-2 bg-slate-100 dark:bg-slate-800/60 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${t.status === "Sold Out" ? "bg-[#e22635]" : "bg-[#1cac78]"}`} style={{ width: `${(t.sold / t.total) * 100}%` }} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 w-8 text-right">{Math.round((t.sold / t.total) * 100)}%</span>
                  <button onClick={() => onNavigate("manage-tickets")} title="Edit ticket" className="p-1 text-slate-400 hover:text-accent">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  </button>
                </div>
              </div>
            ))}
            {!loading && filteredTickets.length > 0 && (
              <Pagination
                page={activeTicketPage}
                pageCount={ticketPageCount}
                pageSize={ticketPageSize}
                totalItems={filteredTickets.length}
                onPageChange={setTicketPage}
                onPageSizeChange={(size) => { setTicketPageSize(size); setTicketPage(1); }}
              />
            )}
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3">
              <div className="relative w-full max-w-md">
                <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => { setOrderSearch(e.target.value); setPage(1); }}
                  placeholder="Search ticket name, type, attendee, ticket ID…"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 placeholder:text-slate-400 focus:outline-none focus:border-primary/50"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={timeRange}
                  onChange={(e) => { setTimeRange(e.target.value as TimeRangeId); setPage(1); }}
                  className="text-[11px] font-bold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 focus:outline-none focus:border-primary"
                >
                  {TIME_RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
                {timeRange === "custom" && (
                  <>
                    <input type="date" value={customFrom} onChange={(e) => { setCustomFrom(e.target.value); setPage(1); }} className="text-[11px] px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300" />
                    <span className="text-[11px] text-slate-400">to</span>
                    <input type="date" value={customTo} onChange={(e) => { setCustomTo(e.target.value); setPage(1); }} className="text-[11px] px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300" />
                  </>
                )}
                <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
                {ORDER_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => { setOrderFilter(f.id); setPage(1); }}
                    className={`text-[10px] font-bold px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                      orderFilter === f.id
                        ? "bg-primary text-white"
                        : "bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    }`}
                  >
                    {f.label}
                    {f.id === "cancel_request" && newCancellationCount > 0 && (
                      <span className="ml-1.5 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-[#e22635] text-white text-[9px]">
                        {newCancellationCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    {["Buyer", "Ticket Type", "Collection", "Qty", "Venue", "Date", "Time", "Total", "Ordered", "Status", "Invoice", "Tickets", ""].map((h) => (
                      <th key={h || "actions"} className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pagedAttendees.length === 0 && (
                    <tr>
                      <td colSpan={13} className="py-8 text-center text-xs text-slate-400">No orders match your search/filter.</td>
                    </tr>
                  )}
                  {pagedAttendees.map(a => (
                    <tr key={a.id} className="border-b border-slate-100/50 dark:border-slate-800/40 hover:bg-slate-50/60 dark:hover:bg-slate-800/20 transition-colors">
                      <td className="py-3 px-3 min-w-[160px]">
                        <p className="font-bold text-xs text-slate-800 dark:text-white whitespace-normal break-words">{a.buyerName}</p>
                        <p className="text-[10px] font-mono text-slate-400">{a.bookingRef}</p>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 whitespace-normal min-w-[120px]">{a.ticketType}</td>
                      <td className="py-3 px-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${a.source === "manual" ? "bg-violet-500/10 text-violet-500" : "bg-primary/10 text-accent"}`}>
                          {collectionLabel(a)}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs font-bold text-slate-700 dark:text-slate-300">{a.quantity}</td>
                      <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 whitespace-normal min-w-[100px]">{a.venueName ?? "—"}</td>
                      <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">{eventDateOnly(a)}</td>
                      <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">{a.ticketTime?.trim() || "—"}</td>
                      <td className="py-3 px-3 text-xs font-bold whitespace-nowrap">
                        {a.refundAmount ? (
                          <span className="text-slate-500 dark:text-slate-400">
                            {/* Original amount paid, what went back to the buyer, and what's still kept (e.g. the cancellation fee). */}
                            <span className="block">
                              {a.paidTotal && a.paidTotal !== a.refundAmount && <span className="line-through opacity-60 mr-1.5">{a.paidTotal}</span>}
                              <span className="text-amber-500">{a.refundAmount} refunded</span>
                            </span>
                            {a.keptTotal && (
                              <span className="block text-[10px] font-semibold text-slate-400">Net kept {a.keptTotal}</span>
                            )}
                          </span>
                        ) : (
                          <span className="text-[#1cac78]">{a.total}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">{a.date}</td>
                      <td className="py-3 px-3">
                        <StatusBadge status={a.status} />
                        <div><CancellationBadge status={a.cancellationStatus} awaitingAdmin={a.refundRequestStatus === "pending_admin"} /></div>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => downloadInvoice(invoiceParamsFor(a))}
                          title="Download invoice"
                          className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/50 hover:text-accent transition-all"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                          Invoice
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => handleDownloadTicket(a)}
                          disabled={a.status === "Refunded" || downloadingTicketId === a.id}
                          title={a.status === "Refunded" ? "Refunded — no ticket" : "Download ticket"}
                          className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-lg border border-primary/30 bg-primary/5 text-accent hover:bg-primary/10 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                          {downloadingTicketId === a.id ? "…" : "Ticket"}
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        <RowMenu
                          onViewDetails={() => setDetailsId(a.id)}
                          onRefund={() => { setRefundMode("manual"); setRefundTarget(a); }}
                          onDelete={a.source === "manual" && a.status === "Confirmed" ? () => setDeleteTarget(a) : undefined}
                          refundDisabled={a.status === "Refunded"}
                          pendingCancellation={a.cancellationStatus === "Pending"}
                          awaitingAdmin={a.refundRequestStatus === "pending_admin"}
                          onApproveCancellation={() => { setRefundMode("approve"); setRefundTarget(a); }}
                          onRejectCancellation={() => setRejectTarget(a)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={activePage}
              pageCount={pageCount}
              pageSize={pageSize}
              totalItems={filteredAttendees.length}
              onPageChange={setPage}
              onPageSizeChange={(n) => { setPageSize(n); setPage(1); }}
            />
          </div>
        )}

        {/* Ticket Emails Tab */}
        {activeTab === "email" && (
          <div className="space-y-4 max-w-2xl">
            {([
              { key: "reminder1Week" as const, label: "Event Reminder (1 week)", desc: "Reminder email sent 1 week before the event" },
              { key: "reminder1Day" as const, label: "Event Reminder (1 day)", desc: "Reminder email sent 1 day before the event" },
              { key: "postEventThankYou" as const, label: "Post-Event Thank You", desc: "Thank you email sent after the event" },
            ]).map(e => (
              <div key={e.key} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/20">
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">{e.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{e.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleEmailSetting(e.key)}
                  disabled={!emailSettings}
                  className={`w-9 h-5 rounded-full relative cursor-pointer transition-colors disabled:opacity-50 ${emailSettings?.[e.key] ? "bg-[#1cac78]" : "bg-slate-300 dark:bg-slate-700"}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${emailSettings?.[e.key] ? "translate-x-4" : "translate-x-0.5"}`} />
                </button>
              </div>
            ))}
            <div className="glass rounded-lg p-5 border-amber-500/20">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-white mb-1">Custom Attendee Add</p>
                  <p className="text-[10px] text-slate-400 leading-snug">You can add free tickets for submitters and selectees. Use the Discount & Waiver section to generate 100% discount codes.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
    )}

    {showArchived && (
      <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowArchived(false)}>
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl shadow-2xl p-5 border border-slate-200 dark:border-slate-800 max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-serif font-black text-slate-900 dark:text-white text-base">Archived Tickets</h3>
            <button onClick={() => setShowArchived(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1" aria-label="Close">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          <p className="text-xs text-slate-400 mb-3">Ticket types removed from sale. Their past orders stay in your records.</p>
          {archivedTickets.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No archived tickets.</p>
          ) : (
            <div className="space-y-2">
              {archivedTickets.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-900/20">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{t.name}</p>
                    <p className="text-[10px] text-slate-400">Sold {t.sold}/{t.total}</p>
                  </div>
                  <span className="text-xs font-extrabold text-slate-500 shrink-0">{t.price}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    )}

    {checkInTarget && (
      <CheckInModal
        key={checkInTarget.id}
        open
        onClose={() => setCheckInTarget(null)}
        buyerName={checkInTarget.buyerName}
        quantity={checkInTarget.quantity}
        checkedInCount={checkInTarget.checkedInCount}
        onSave={async (count) => {
          await handleCheckIn(checkInTarget.id, count);
        }}
      />
    )}

    {refundTarget && (
      <RefundModal
        key={refundTarget.id}
        attendee={refundTarget}
        open
        onClose={() => setRefundTarget(null)}
        presetQuantity={refundMode === "approve" ? refundTarget.cancellationRequestedQty ?? undefined : undefined}
        presetAmount={
          refundMode === "approve" && refundTarget.cancellationEstimatedRefund
            ? Number(refundTarget.cancellationEstimatedRefund.replace(/[^0-9.]/g, ""))
            : undefined
        }
        onRefund={async (type, quantity) => {
          if (refundMode === "approve") {
            await handleApproveCancellation(refundTarget);
          } else {
            await handleRefund(refundTarget, type, quantity);
          }
        }}
      />
    )}

    <ConfirmModal
      open={!!rejectTarget}
      title="Decline cancellation request?"
      message={rejectTarget ? `${rejectTarget.buyerName}'s cancellation request will be declined. Their tickets stay confirmed and no refund is issued.` : ""}
      confirmLabel="Decline Request"
      destructive
      onConfirm={confirmRejectCancellation}
      onCancel={() => setRejectTarget(null)}
    />

    <ConfirmModal
      open={!!deleteTarget}
      title="Remove this order?"
      message={deleteTarget ? `This removes ${deleteTarget.buyerName}'s order entirely. This cannot be undone.` : ""}
      confirmLabel="Remove Order"
      destructive
      onConfirm={confirmDelete}
      onCancel={() => setDeleteTarget(null)}
    />
    </>
  );
}
