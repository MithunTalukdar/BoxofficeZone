"use client";

import { MetricArt } from "./HubArt";
import { Ticket as TicketIcon } from "lucide-react";
import PanelHeading from "@/components/dashboard/PanelHeading";
import { sharedGet } from "@/lib/sharedGet";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { SkeletonList } from "./Skeleton";

type Ticket = {
  id: string;
  event: string;
  type: string;
  status: "Active" | "Expired";
  date: string;
  time: string;
  venue: string;
  price: string;
  seat: string;
  free: boolean;
};

function TicketsPanel() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [downloadError, setDownloadError] = useState("");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const loadTickets = useCallback(() => {
    setLoading(true);
    setLoadError("");
    sharedGet("/api/v1/tickets/me")
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't load your tickets.");
        setTickets(json?.data ?? []);
      })
      .catch((err) => {
        setTickets([]);
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load your tickets. Please try again.");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { loadTickets(); }, 0);
    return () => clearTimeout(t);
  }, [loadTickets]);

  // kind "invoice" = the receipt; "ticket" = the printable admission ticket.
  const downloadDocument = async (t: Ticket, kind: "invoice" | "ticket") => {
    setDownloadError("");
    setDownloadingId(`${kind}:${t.id}`);
    try {
      const res = await fetch(`/api/v1/tickets/${t.id}/${kind}`);
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${kind}-${t.seat}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setDownloadError("The document could not be downloaded. Please try again.");
    } finally {
      setDownloadingId(null);
    }
  };

  const statusStyle: Record<string, string> = {
    Active: "bg-[#1cac78]/10 text-[#1cac78]",
    Expired: "bg-slate-400/10 text-slate-400",
  };

  // State hooks
  const [filter, setFilter] = useState<"All" | "Booked" | "Free" | "Expired">("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"all" | "newest" | "oldest">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [isLimitDropdownOpen, setIsLimitDropdownOpen] = useState(false);

  // Filter logic
  const filtered = tickets.filter(t => {
    // Interactive status filter
    if (filter === "Booked" && t.status !== "Active") return false;
    if (filter === "Free" && !t.free) return false;
    if (filter === "Expired" && t.status !== "Expired") return false;

    // Search query filter (matches event name, type, seat, or venue)
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      return (
        t.event.toLowerCase().includes(q) ||
        t.type.toLowerCase().includes(q) ||
        t.seat.toLowerCase().includes(q) ||
        t.venue.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Sort logic
  const parseDate = (d: string) => new Date(d).getTime();
  const sorted = sortBy === "all"
    ? filtered
    : [...filtered].sort((a, b) =>
        sortBy === "newest"
          ? parseDate(b.date) - parseDate(a.date)
          : parseDate(a.date) - parseDate(b.date)
      );

  // Pagination calculations
  const totalItems = sorted.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);

  const paginatedTickets = sorted.slice(startIndex, endIndex);

  return (
    <div className="space-y-6">
      <PanelHeading icon={TicketIcon} title="My Tickets"
        description="Manage purchased tickets and view free ticket availability for your selected projects.">
        <Link
          href="/tickets"
          className="btn-red text-xs px-4 py-2.5 flex items-center gap-1.5 shadow-sm shrink-0"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          Purchase Tickets
        </Link>
      </PanelHeading>
      <div className="glass rounded-lg p-6">
        {downloadError && <p role="alert" className="text-red-700 dark:text-red-300 mb-4">{downloadError}</p>}
        {/* Summary Filter Cards */}
        <div className="hub-ticket-metrics grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {[
            { label: "Booked Tickets", value: tickets.filter(t => t.status === "Active").length.toString(), type: "Booked" as const },
            { label: "Expired Tickets", value: tickets.filter(t => t.status === "Expired").length.toString(), type: "Expired" as const },
            { label: "Free Tickets Available", value: tickets.filter(t => t.free).length.toString(), type: "Free" as const },
          ].map((s, index) => {
            const isActive = filter === s.type;
            return (
              <button
                type="button"
                aria-pressed={isActive}
                key={s.label}
                onClick={() => { setFilter(isActive ? "All" : s.type); setCurrentPage(1); }}
              >
                <strong>{s.value}</strong>
                <span>{s.label}</span>
                <MetricArt index={index} />
              </button>
            );
          })}
        </div>

        {/* Search bar + Sort filters */}
        <div className="mb-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="relative w-full sm:flex-1 min-w-0 max-w-md">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-450">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="text"
              aria-label="Search tickets"
              placeholder="Search by event, seat, or venue..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-2 text-slate-750 dark:text-slate-300 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Sort filters */}
          <div className="hub-sort flex items-center gap-1.5 shrink-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">Sort:</span>
            {(["all", "newest", "oldest"] as const).map(s => (
              <button
                key={s}
                aria-pressed={sortBy === s}
                onClick={() => { setSortBy(s); setCurrentPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                  sortBy === s
                    ? "bg-primary border-primary text-white"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/30"
                }`}
              >
                {s === "all" ? "All" : s === "newest" ? "Newest" : "Oldest"}
              </button>
            ))}
          </div>
        </div>

        {/* Active filter pill */}
        {(filter !== "All" || searchQuery !== "" || sortBy !== "all") && (
          <div className="flex flex-wrap items-center gap-2 mb-4 bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800/60">
            <span className="text-xs text-slate-500 dark:text-slate-400">Active filters:</span>
            {filter !== "All" && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold bg-primary/10 text-accent border border-primary/20 rounded-full px-2.5 py-1">
                Filter: {filter}
                <button onClick={() => { setFilter("All"); setCurrentPage(1); }} className="hover:text-slate-950 dark:hover:text-white font-bold ml-1">
                  &times;
                </button>
              </span>
            )}
            {sortBy !== "all" && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold bg-primary/10 text-accent border border-primary/20 rounded-full px-2.5 py-1">
                Sort: {sortBy === "newest" ? "Newest" : "Oldest"}
                <button onClick={() => { setSortBy("all"); setCurrentPage(1); }} className="hover:text-slate-950 dark:hover:text-white font-bold ml-1">
                  &times;
                </button>
              </span>
            )}
            {searchQuery !== "" && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold bg-primary/10 text-accent border border-primary/20 rounded-full px-2.5 py-1">
                Search: &quot;{searchQuery}&quot;
                <button onClick={() => { setSearchQuery(""); setCurrentPage(1); }} className="hover:text-slate-950 dark:hover:text-white font-bold ml-1">
                  &times;
                </button>
              </span>
            )}
            <button
              onClick={() => {
                setFilter("All");
                setSearchQuery("");
                setSortBy("all");
                setCurrentPage(1);
              }}
              className="text-xs text-accent hover:text-accent/80 font-medium ml-auto"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Tickets List */}
        <div className="space-y-3">
          {loading && <SkeletonList rows={4} />}
          {!loading && loadError && (
            <div role="alert" className="text-center py-10 px-4 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/40 bg-red-50/60 dark:bg-red-950/20 rounded-xl space-y-3">
              <p className="font-semibold text-sm">{loadError}</p>
              <button type="button" onClick={loadTickets} className="btn-ghost text-xs px-4 py-1.5">Retry</button>
            </div>
          )}
          {!loading && !loadError && paginatedTickets.map((t) => (
            <div key={t.id} data-tier={t.type} data-status={t.status} className={`digital-pass rounded-xl border p-4 relative overflow-hidden flex flex-col md:flex-row gap-4 items-stretch ${t.status === "Active" ? "border-primary/20 bg-primary/3" : "border-slate-200 dark:border-slate-800 glass"}`}>
              {/* Left Side: Ticket Details */}
              <div className="flex-1 flex gap-3.5">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${t.status === "Active" ? "bg-primary/15 text-accent" : "bg-slate-100 dark:bg-slate-800 text-slate-400"}`}>
                  <svg className="w-5.5 h-5.5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" /></svg>
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="font-bold text-slate-800 dark:text-white text-sm leading-snug">{t.event}</p>
                      {t.free && (
                        <span className="bg-[#1cac78]/15 text-[#1cac78] text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0">
                          Free Ticket
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-semibold text-slate-500 mt-0.5">{t.type} · Booking Ref: {t.seat}</p>

                    {/* Date, Time & Venue Inline Details */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-slate-450 dark:text-slate-500">
                      <div className="flex items-center gap-1">
                        <svg className="w-3.5 h-3.5 text-slate-450 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>Event Date: <strong className="text-slate-600 dark:text-slate-350">{t.date}</strong></span>
                      </div>
                      <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
                      <div className="flex items-center gap-1">
                        <svg className="w-3.5 h-3.5 text-slate-450 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>Event Time: <strong className="text-slate-600 dark:text-slate-350">{t.time}</strong></span>
                      </div>
                      <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
                      <div className="flex items-center gap-1">
                        <svg className="w-3.5 h-3.5 text-slate-450 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>Venue: <strong className="text-slate-600 dark:text-slate-350">{t.venue}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-3">
                    <button
                      type="button"
                      disabled={downloadingId === `ticket:${t.id}`}
                      onClick={() => downloadDocument(t, "ticket")}
                      className="btn-red text-[9px] px-3 py-1 flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                      </svg>
                      {downloadingId === `ticket:${t.id}` ? "Downloading…" : "Download Ticket"}
                    </button>
                    <button
                      type="button"
                      disabled={downloadingId === `invoice:${t.id}`}
                      onClick={() => downloadDocument(t, "invoice")}
                      className="btn-ghost text-[9px] px-3 py-1 flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      {downloadingId === `invoice:${t.id}` ? "Downloading…" : "Download Invoice"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Side Ticket Stub */}
              <div className="flex flex-row md:flex-col items-center justify-between md:justify-center gap-2 pt-3 md:pt-0 md:pl-4 border-t md:border-t-0 md:border-l border-dashed border-slate-200 dark:border-slate-800/80 shrink-0 md:w-24 text-center">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5 md:hidden">Price</span>
                  <p className="font-extrabold text-slate-800 dark:text-slate-100 text-sm md:text-base leading-none">{t.price}</p>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1 md:hidden">Status</span>
                  <span className={`text-[9px] font-black px-2.5 py-0.5 rounded-full inline-block leading-none ${statusStyle[t.status]}`}>{t.status}</span>
                </div>
              </div>
            </div>
          ))}
          {!loading && !loadError && paginatedTickets.length === 0 && (
            <div className="text-center py-16 text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              <svg className="w-12 h-12 mx-auto text-accent dark:text-[#38bdf8] opacity-75 mb-3" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6a3 3 0 00-3-3H6.75A3.75 3.75 0 003 6.75v10.5A3.75 3.75 0 006.75 21h6.75a3 3 0 003-3V6z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6h1.5a3 3 0 013 3v6a3 3 0 01-3 3h-1.5" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 2" d="M16.5 3v18" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 9h5m-5 4h3" />
              </svg>
              <p className="font-semibold text-slate-600 dark:text-slate-350">No tickets found matching the filters.</p>
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        {totalItems > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
              {/* Show items label */}
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing <span className="font-bold text-slate-800 dark:text-slate-200">{startIndex + 1}</span> to{" "}
                <span className="font-bold text-slate-800 dark:text-slate-200">{endIndex}</span> of{" "}
                <span className="font-bold text-slate-800 dark:text-slate-200">{totalItems}</span> tickets
              </p>

              {/* Limit selector */}
              <div className="relative shrink-0">
                <button
                  onClick={() => setIsLimitDropdownOpen(!isLimitDropdownOpen)}
                  className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:border-primary/40 transition-colors"
                >
                  <span className="text-slate-400 font-medium">Show:</span>
                  <span className="text-accent">{itemsPerPage}</span>
                  <svg className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${isLimitDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {isLimitDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setIsLimitDropdownOpen(false)}
                    />
                    <div className="absolute left-0 bottom-full mb-1.5 w-28 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg p-1 z-40">
                      {[5, 20, 50, 100].map((limit) => (
                        <button
                          key={limit}
                          onClick={() => {
                            setItemsPerPage(limit);
                            setCurrentPage(1);
                            setIsLimitDropdownOpen(false);
                          }}
                          className={`w-full text-left text-xs px-2.5 py-1.5 rounded-md font-semibold transition-colors ${itemsPerPage === limit
                            ? "bg-primary/10 text-accent font-bold"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"
                            }`}
                        >
                          {limit} tickets
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Page buttons */}
            <div className="flex items-center gap-1.5">
              <button
                disabled={activePage === 1}
                onClick={() => setCurrentPage(activePage - 1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                </svg>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setCurrentPage(p)}
                  className={`min-w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition-all ${activePage === p
                    ? "bg-primary text-white shadow-md shadow-primary/15 font-black"
                    : "border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                >
                  {p}
                </button>
              ))}

              <button
                disabled={activePage === totalPages}
                onClick={() => setCurrentPage(activePage + 1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default TicketsPanel;
