"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { SkeletonTableRow } from "./Skeleton";

type DownloadRequest = {
  id: string;
  festival: string;
  festivalLogo: string;
  project: string;
  projectPoster: string;
  projectInfo: string; // Additional details (e.g. "Drama · 104 mins")
  date: string;
  status: "Pending" | "Approved" | "Denied" | "Revoked";
};

export default function DownloadRequestsPanel() {
  const [requests, setRequests] = useState<DownloadRequest[]>([]);
  const reducedMotion = useReducedMotion();
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/v1/download-requests")
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((json) => setRequests(json.data ?? []))
      .catch(() => setProblem("Could not load download requests. Refresh to retry."))
      .finally(() => setLoading(false));
  }, []);

  // Update local state and trigger the sidebar-badge listener
  const updateRequestsState = (updated: DownloadRequest[]) => {
    setRequests(updated);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("downloadRequestsUpdated"));
    }
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleStatusToggle = (status: string) => {
    setSelectedStatuses((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  const handleAction = async (id: string, newStatus: "Approved" | "Denied" | "Revoked") => {
    if (saving) return;
    setSaving(id);
    setProblem("");
    try {
      const res = await fetch(`/api/v1/download-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (!res.ok || json.data?.status !== newStatus) {
        setProblem(json.error?.message || "Access could not be updated. Refresh to retry.");
        return;
      }
      updateRequestsState(requests.map((req) => req.id === id ? { ...req, status: newStatus } : req));
    } catch {
      setProblem("Could not confirm the change. Refresh to check the latest status.");
    } finally {
      setSaving(null);
    }
  };

  // Filtered requests
  const filteredRequests = requests.filter((req) => {
    const matchesSearch =
      req.festival.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.project.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      selectedStatuses.length === 0 || selectedStatuses.includes(req.status);
    return matchesSearch && matchesStatus;
  });

  const pendingCount = requests.filter((r) => r.status === "Pending").length;

  return (
    <div className="space-y-6 w-full min-w-0 mx-auto">
      {/* Main Glass Panel */}
      <div className="glass rounded-2xl p-4 sm:p-6 space-y-6 bg-white dark:bg-[#060608]/90 border border-slate-200/80 dark:border-slate-800/80 shadow-2xl backdrop-blur-xl">
        
        {/* Title and Description */}
        <div className="space-y-2 border-b border-slate-100 dark:border-slate-850 pb-5">
          <div className="flex items-center justify-between gap-4">
            <h1 className="font-serif text-2xl font-black text-slate-900 dark:text-white leading-none">
              Download Requests
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            Approve or revoke file downloads for each project and festival. Screener access follows your project settings.
          </p>
          <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 text-xs font-bold pt-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1cac78]" />
            <span>
              You have {pendingCount} pending download request{pendingCount !== 1 ? "s" : ""}.
            </span>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-col md:flex-row gap-4 items-end">
          
          {/* Status Filter Dropdown */}
          <div className="w-full md:w-72 relative" ref={dropdownRef} onKeyDown={(event) => {
            if (event.key === "Escape") {
              setDropdownOpen(false);
              dropdownRef.current?.querySelector("button")?.focus();
            }
          }}>
            <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-2 uppercase tracking-widest">
              Filter By Status
            </label>
            <button
              aria-expanded={dropdownOpen}
              aria-label="Filter requests by status"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="w-full bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-slate-200 flex items-center justify-between hover:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all font-semibold"
            >
              <span className="truncate">
                {selectedStatuses.length === 0
                  ? "All Statuses"
                  : selectedStatuses.join(", ")}
              </span>
              <svg className={`w-4 h-4 text-slate-400 transition-transform duration-250 ${dropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
              </svg>
            </button>

            {/* Dropdown Menu Option List */}
            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: reducedMotion ? 0 : 0.15 }}
                  className="absolute left-0 right-0 mt-2 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden p-2.5 space-y-1"
                >
                  {["Pending", "Approved", "Denied", "Revoked"].map((status) => {
                    const isChecked = selectedStatuses.includes(status);
                    return (
                      <button
                        key={status}
                        onClick={() => handleStatusToggle(status)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold text-left text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-white transition-all"
                      >
                        <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${isChecked ? "bg-primary border-primary" : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-850"}`}>
                          {isChecked && (
                            <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" strokeWidth="3.5" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                            </svg>
                          )}
                        </div>
                        {status}
                      </button>
                    );
                  })}

                  {selectedStatuses.length > 0 && (
                    <div className="border-t border-slate-100 dark:border-slate-800/60 pt-2 mt-2 flex justify-end">
                      <button
                        onClick={() => setSelectedStatuses([])}
                        className="text-[10px] font-black text-accent hover:underline uppercase tracking-wider"
                      >
                        Clear Filters
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Search Input Filter */}
          <div className="flex-1 w-full">
            <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-2 uppercase tracking-widest">
              Search Projects / Festivals
            </label>
            <div className="relative">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-600 dark:text-slate-300" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.602 10.602Z" />
              </svg>
              <input
                type="search"
                aria-label="Search projects and festivals"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Project or festival"
                className="w-full bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl pl-12 pr-4 py-3 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-550 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-semibold"
              />
            </div>
          </div>
        </div>

        {problem && <p role="alert" className="rounded-xl border border-current px-4 py-3 text-sm">{problem}</p>}
        <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/20 dark:bg-slate-900/10 shadow-inner">
          <table aria-label="Download requests" className="download-requests w-full lg:min-w-[800px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-slate-100/50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800">
                <th className="px-6 py-4.5 text-[11px] font-black text-slate-600 dark:text-slate-300 dark:text-slate-400 uppercase tracking-[0.15em]">Project</th>
                <th className="px-6 py-4.5 text-[11px] font-black text-slate-600 dark:text-slate-300 dark:text-slate-400 uppercase tracking-[0.15em]">Festival</th>
                <th className="px-6 py-4.5 text-[11px] font-black text-slate-600 dark:text-slate-300 dark:text-slate-400 uppercase tracking-[0.15em]">Date Requested</th>
                <th className="px-6 py-4.5 text-[11px] font-black text-slate-600 dark:text-slate-300 dark:text-slate-400 uppercase tracking-[0.15em]">Status</th>
                <th className="px-6 py-4.5 text-[11px] font-black text-slate-600 dark:text-slate-300 dark:text-slate-400 uppercase tracking-[0.15em] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <>
                  <SkeletonTableRow cols={5} />
                  <SkeletonTableRow cols={5} />
                  <SkeletonTableRow cols={5} />
                  <SkeletonTableRow cols={5} />
                </>
              ) : filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center text-slate-400 dark:text-slate-300">
                    <div className="flex flex-col items-center justify-center space-y-3 max-w-sm mx-auto">
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-300">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
                        </svg>
                      </div>
                      <span className="font-serif text-lg font-bold text-slate-800 dark:text-slate-200">No Records Available</span>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        No download authorization requests were found matching your selected search or status filters.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => {
                  
                  // Status Badge Colors with Glowing Dot style
                  const badgeConfig = {
                    Pending: {
                      dot: "bg-amber-500",
                      badge: "bg-amber-500/10 text-amber-500 border-amber-500/20",
                    },
                    Approved: {
                      dot: "bg-[#1cac78]",
                      badge: "bg-[#1cac78]/10 text-[#1cac78] border-[#1cac78]/20",
                    },
                    Denied: {
                      dot: "bg-red-500",
                      badge: "bg-red-500/10 text-red-500 border-red-500/20",
                    },
                    Revoked: {
                      dot: "bg-slate-400",
                      badge: "bg-slate-400/10 text-slate-400 border-slate-400/20",
                    },
                  };

                  const currentBadge = badgeConfig[req.status];

                  return (
                    <tr key={req.id} data-request-row="" aria-busy={saving === req.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-800/10 transition-all duration-200 group">
                      
                      {/* Project Poster, Title & Metadata */}
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-4">
                          <div className="relative w-12 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md group-hover:scale-102 transition-transform duration-250 bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                            {req.projectPoster ? (
                              <img
                                src={req.projectPoster}
                                alt={req.project}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <svg className="w-5 h-5 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                              </svg>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
                          </div>
                          <div className="space-y-1">
                            <h4 className="font-serif text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-accent transition-colors leading-snug">
                              {req.project}
                            </h4>
                            <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                              {req.projectInfo}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Festival Logo & Name */}
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-center shrink-0 bg-slate-100 dark:bg-slate-800">
                            {req.festivalLogo ? (
                              <img
                                src={req.festivalLogo}
                                alt={req.festival}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-[10px] font-black text-slate-400">{req.festival.charAt(0).toUpperCase()}</span>
                            )}
                          </div>
                          <span className="font-serif text-sm font-bold text-slate-850 dark:text-slate-200 leading-snug">
                            {req.festival}
                          </span>
                        </div>
                      </td>

                      {/* Date Requested */}
                      <td className="px-6 py-5">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            {req.date}
                          </span>
                          <span className="block text-[10px] text-slate-400">
                            Requested Date
                          </span>
                        </div>
                      </td>

                      {/* Glowing Dot Status Badge */}
                      <td className="px-6 py-5">
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold border uppercase tracking-wide ${currentBadge.badge}`}>
                          <span className={`w-1 h-1 rounded-full ${currentBadge.dot}`} />
                          {req.status}
                        </span>
                      </td>

                      {/* Actions Panel with premium interactions */}
                      <td className="px-6 py-5 text-right">
                        <div className="flex justify-end items-center gap-2.5">
                          {req.status === "Pending" && (
                            <>
                              <button
                                disabled={saving !== null} onClick={() => handleAction(req.id, "Approved")}
                                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#1cac78]/10 hover:bg-[#1cac78] text-[#1cac78] hover:text-white border border-[#1cac78]/25 hover:border-transparent hover:shadow-lg hover:shadow-[#1cac78]/20 transition-all duration-200 cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                disabled={saving !== null} onClick={() => handleAction(req.id, "Denied")}
                                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white border border-red-500/25 hover:border-transparent hover:shadow-lg hover:shadow-red-500/20 transition-all duration-200 cursor-pointer"
                              >
                                Deny
                              </button>
                            </>
                          )}
                          {req.status === "Approved" && (
                            <button
                              disabled={saving !== null} onClick={() => handleAction(req.id, "Revoked")}
                              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white border border-slate-200 dark:border-transparent transition-all duration-200 cursor-pointer"
                            >
                              Revoke Access
                            </button>
                          )}
                          {(req.status === "Denied" || req.status === "Revoked") && (
                            <button
                              disabled={saving !== null} onClick={() => handleAction(req.id, "Approved")}
                              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-primary/10 hover:bg-primary text-accent hover:text-white border border-primary/25 hover:border-transparent hover:shadow-lg hover:shadow-primary/25 transition-all duration-200 cursor-pointer"
                            >
                              Approve Access
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
