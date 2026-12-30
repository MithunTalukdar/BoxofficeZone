"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SkeletonList } from "./Skeleton";
import { formatEventSchedule, type Attendee } from "./attendees/types";
import CheckInModal from "./attendees/CheckInModal";
import AttendeeCard from "./attendees/AttendeeCard";
import Pagination from "./attendees/Pagination";
import BackToTopButton from "./attendees/BackToTopButton";
import { exportWorkbook } from "@/lib/xlsx-export";

const DEFAULT_PAGE_SIZE = 50;

function IconCheck() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

type StatusFilter = "all" | "checked-in" | "absent";

type TimeRangeId = "all" | "today" | "7d" | "30d" | "month" | "custom";
const TIME_RANGES: { id: TimeRangeId; label: string }[] = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "month", label: "This Month" },
  { id: "custom", label: "Custom Range" },
];

const STATUS_OPTIONS: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "checked-in", label: "Checked In" },
  { id: "absent", label: "Absent" },
];

const IconChevron = () => (
  <svg className="w-3.5 h-3.5 text-slate-400 pointer-events-none shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
);

export default function OrgManageAttendeesPanel() {
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [timeRange, setTimeRange] = useState<TimeRangeId>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  // false = the active list; true = orders the organizer archived (restorable).
  const [showArchived, setShowArchived] = useState(false);

  const [checkInTarget, setCheckInTarget] = useState<Attendee | null>(null);

  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [page, setPage] = useState(1);

  // The search bar starts in its normal spot next to the title. Once that
  // spot scrolls off the top of the screen, we swap in a clone rendered
  // through a sticky slot that OrganizerDashboardClient exposes — that slot
  // sits outside the framer-motion animated wrapper this panel is inside,
  // which is necessary because a transformed ancestor (framer-motion leaves
  // an inline transform even at rest) breaks native `position: sticky` for
  // any descendant in every browser, so the clone can't just live in-flow
  // here. The slot itself uses real CSS sticky, so its position is always
  // exactly right — no manual pixel math.
  const [toolbarSlot, setToolbarSlot] = useState<HTMLElement | null>(null);
  const searchAnchorRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    (async () => {
      setToolbarSlot(document.getElementById("org-panel-toolbar-slot"));
    })();
  }, []);

  useEffect(() => {
    const update = () => {
      const el = searchAnchorRef.current;
      const slot = document.getElementById("org-panel-toolbar-slot");
      if (!el || !slot) return;
      // The slot is natively sticky, so its own rect.top is always exactly
      // the correct landing position — no need to know navbar/subheader
      // heights ourselves.
      setStuck(el.getBoundingClientRect().top <= slot.getBoundingClientRect().top);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const load = async () => {
    const res = await fetch("/api/v1/organizer/tickets/attendees");
    const json = await res.json().catch(() => ({ data: { attendees: [] } }));
    setAttendees(json.data?.attendees ?? []);
    setLoading(false);
  };

  useEffect(() => {
    (async () => { await load(); })();
  }, []);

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

  // Time filter applies to when the order was placed.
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

  const archivedCount = attendees.filter((a) => a.archivedAt && a.status !== "Refunded").length;

  const handleArchive = async (a: Attendee) => {
    const restoring = !!a.archivedAt;
    const res = await fetch(`/api/v1/organizer/tickets/attendees/${a.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: restoring ? "restore" : "archive" }),
    });
    if (res.ok) {
      const json = await res.json().catch(() => null);
      setAttendees((prev) => prev.map((x) => (x.id === a.id ? { ...x, archivedAt: json?.data?.archivedAt ?? null } : x)));
    }
  };

  const filtered = attendees.filter((a) => {
    if (showArchived !== !!a.archivedAt) return false;
    if (!inTimeRange(a)) return false;
    // A partial refund still leaves real confirmed tickets (order.quantity was
    // reduced, not zeroed) — only drop orders that were refunded in full.
    if (a.status === "Refunded") return false;
    if (statusFilter === "checked-in" && a.checkedInCount <= 0) return false;
    if (statusFilter === "absent" && a.checkedInCount > 0) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      a.buyerName.toLowerCase().includes(q) ||
      a.buyerEmail.toLowerCase().includes(q) ||
      a.bookingRef.toLowerCase().includes(q) ||
      a.ticketType.toLowerCase().includes(q)
    );
  });

  // Downloads exactly what the table currently lists (search / time / status filters applied).
  const handleDownloadReport = () => {
    exportWorkbook(`boxofficezone-attendees-${showArchived ? "archived-" : ""}${new Date().toISOString().slice(0, 10)}.xlsx`, [
      {
        name: showArchived ? "Archived Attendees" : "Attendees",
        rows: filtered.map((a) => ({
          "Ticket Number": a.bookingRef,
          Name: a.buyerName,
          Email: a.buyerEmail,
          Phone: a.buyerPhone ?? "",
          "Ticket Type": a.ticketType,
          Quantity: a.quantity,
          Venue: a.venueName ?? "",
          "Event Date & Time": formatEventSchedule(a),
          "Checked In": `${a.checkedInCount}/${a.quantity}`,
          Status: a.status,
          "Ordered On": a.date,
        })),
      },
    ]);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const searchInput = (
    <input
      type="text"
      placeholder="Search name, email, ticket #…"
      value={search}
      onChange={(e) => { setSearch(e.target.value); setPage(1); }}
      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-white placeholder:text-slate-400 text-xs focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
    />
  );

  const dropdownShell = "relative inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs shrink-0 hover:border-primary/50 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all";
  const selectCls = "absolute inset-0 w-full h-full opacity-0 cursor-pointer";

  // "All Time" + "Status: All" dropdowns — native selects laid invisibly over a styled label.
  const statusFilterControl = (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {timeRange === "custom" && (
        <>
          <input type="date" value={customFrom} onChange={(e) => { setCustomFrom(e.target.value); setPage(1); }} className="text-[11px] px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300" />
          <span className="text-[11px] text-slate-400">to</span>
          <input type="date" value={customTo} onChange={(e) => { setCustomTo(e.target.value); setPage(1); }} className="text-[11px] px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300" />
        </>
      )}
      <label className={dropdownShell}>
        <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="2" /><path strokeLinecap="round" d="M3 9.5h18M8 3v3M16 3v3" /></svg>
        <span className="font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">{TIME_RANGES.find((r) => r.id === timeRange)?.label}</span>
        <IconChevron />
        <select aria-label="Time range" value={timeRange} onChange={(e) => { setTimeRange(e.target.value as TimeRangeId); setPage(1); }} className={selectCls}>
          {TIME_RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
      </label>
      <label className={dropdownShell}>
        <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
        <span className="text-slate-400 whitespace-nowrap">Status:</span>
        <span className="font-bold text-accent whitespace-nowrap min-w-[52px]">{STATUS_OPTIONS.find((o) => o.id === statusFilter)?.label}</span>
        <IconChevron />
        <select aria-label="Status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as StatusFilter); setPage(1); }} className={selectCls}>
          {STATUS_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </label>
    </div>
  );

  const searchToolbar = (
    <div className="px-4 sm:px-6 lg:px-8 py-2.5 bg-white dark:bg-black border-b border-slate-100 dark:border-slate-800/80 animate-[fadeSlide_0.15s_ease_forwards]">
      <div className="flex items-center justify-between gap-3 max-w-[1400px] w-full mx-auto">
        <div className="w-full sm:w-64">{searchInput}</div>
        {statusFilterControl}
      </div>
    </div>
  );

  return (
    <>
      {toolbarSlot && stuck && createPortal(searchToolbar, toolbarSlot)}

      <div className="space-y-6">
          <div className="glass rounded-lg p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Manage Attendees</h2>
                <p className="text-sm text-slate-400 mt-0.5">Check attendees in and manage their orders</p>
              </div>
              <div className={`flex items-center gap-3 w-full sm:w-auto ${stuck ? "invisible" : ""}`}>
                {statusFilterControl}
              </div>
            </div>

            {/* Search sits at the left, directly above the #Ticket Number column. */}
            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div ref={searchAnchorRef} className={`w-full sm:w-64 ${stuck ? "invisible" : ""}`}>
                {searchInput}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  disabled={filtered.length === 0}
                  className="btn-ghost text-xs px-4 py-2.5 flex items-center gap-1.5 disabled:opacity-50"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" /></svg>
                  Download Report
                </button>
                <button
                  type="button"
                  onClick={() => { setShowArchived((v) => !v); setPage(1); }}
                  className={`text-xs px-4 py-2.5 flex items-center gap-1.5 rounded-lg font-bold border transition-all ${
                    showArchived
                      ? "bg-primary text-white border-primary"
                      : "btn-ghost"
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>
                  {showArchived ? "Back to Attendees" : `Archive${archivedCount > 0 ? ` (${archivedCount})` : ""}`}
                </button>
              </div>
            </div>

            <div className="mt-4">
              {loading && <SkeletonList rows={4} />}

              {!loading && filtered.length === 0 && (
                <p className="text-sm text-slate-400 text-center py-10">
                  {showArchived ? "No archived attendees." : attendees.length === 0 ? "No ticket orders yet." : "No attendees match your search."}
                </p>
              )}

              {!loading && filtered.length > 0 && (
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800">
                        <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">#Ticket Number</th>
                        <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Name</th>
                        <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Email</th>
                        <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Ticket Type</th>
                        <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Venue</th>
                        <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Event Date &amp; Time</th>
                        <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Check-in</th>
                        <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">{showArchived ? "Restore" : "Archive"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageItems.map((a) => {
                        const fullyCheckedIn = a.checkedInCount >= a.quantity && a.quantity > 0;
                        return (
                          <tr key={a.id} className="border-b border-slate-100/50 dark:border-slate-800/40 hover:bg-slate-50/60 dark:hover:bg-slate-800/20 transition-colors">
                            <td className="py-3 px-3 text-xs font-mono text-slate-500">{a.bookingRef}</td>
                            <td className="py-3 px-3">
                              <p className="font-bold text-xs text-slate-800 dark:text-white">{a.buyerName}</p>
                              {a.isCreator && (
                                <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-primary/10 text-accent">Creator</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-xs text-slate-500">{a.buyerEmail}</td>
                            <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400">{a.ticketType}</td>
                            <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 whitespace-normal min-w-[110px]">{a.venueName ?? "—"}</td>
                            <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">{formatEventSchedule(a)}</td>
                            <td className="py-3 px-3">
                              <button
                                type="button"
                                onClick={() => handleQuickCheckIn(a)}
                                disabled={a.status !== "Confirmed" && a.status !== "Partially Refunded"}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold shadow-sm transition-all cursor-pointer hover:-translate-y-px hover:shadow-md active:translate-y-0 active:shadow-sm disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-sm disabled:shadow-none ${
                                  fullyCheckedIn
                                    ? "bg-[#1cac78] text-white hover:bg-[#189c69]"
                                    : a.checkedInCount > 0
                                    ? "bg-amber-500 text-white hover:bg-amber-600"
                                    : "bg-primary text-white hover:bg-[#0169b8]"
                                }`}
                              >
                                {fullyCheckedIn && <IconCheck />}
                                {fullyCheckedIn ? "Checked In" : `${a.checkedInCount}/${a.quantity} Checked In`}
                              </button>
                            </td>
                            <td className="py-3 px-3">
                              <button
                                type="button"
                                onClick={() => handleArchive(a)}
                                title={a.archivedAt ? "Restore to the active list" : "Archive this attendee"}
                                aria-label={a.archivedAt ? "Restore" : "Archive"}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-accent hover:border-primary/50 transition-all"
                              >
                                {a.archivedAt ? (
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a5 5 0 010 10h-3m-7-6l-3 3m0 0l3 3m-3-3h13" transform="translate(0 -4)" /></svg>
                                ) : (
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>
                                )}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <Pagination
                    page={currentPage}
                    pageCount={pageCount}
                    pageSize={pageSize}
                    totalItems={filtered.length}
                    onPageChange={setPage}
                    onPageSizeChange={handlePageSizeChange}
                  />
                </div>
              )}

              {!loading && filtered.length > 0 && (
                <div className="md:hidden">
                  <div className="space-y-3">
                    {pageItems.map((a) => (
                      <AttendeeCard
                        key={a.id}
                        attendee={a}
                        onCheckIn={() => handleQuickCheckIn(a)}
                        onArchive={() => handleArchive(a)}
                      />
                    ))}
                  </div>
                  <Pagination
                    page={currentPage}
                    pageCount={pageCount}
                    pageSize={pageSize}
                    totalItems={filtered.length}
                    onPageChange={setPage}
                    onPageSizeChange={handlePageSizeChange}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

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

      <BackToTopButton />
    </>
  );
}
