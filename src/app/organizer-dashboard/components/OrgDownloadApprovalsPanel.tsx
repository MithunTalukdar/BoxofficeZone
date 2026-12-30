"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { SkeletonTableRow } from "./Skeleton";
import VideoEmbedModal from "./VideoEmbedModal";

type DownloadRequestRow = {
  id: string;
  project: string;
  projectImage: string;
  creator: string;
  festival: string;
  screenerUrl: string;
  /** Password-protected project the creator hasn't approved yet: View asks for the password. */
  screenerPasswordRequired?: boolean;
  status: "Pending" | "Approved" | "Denied" | "Revoked";
  requestedAt: string;
  respondedAt: string;
};

export default function OrgDownloadApprovalsPanel() {
  const [requests, setRequests] = useState<DownloadRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [embedRequest, setEmbedRequest] = useState<DownloadRequestRow | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<{ id: string; message: string } | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ id: string; message: string } | null>(null);

  // Password-protected projects: View asks for the project password until the
  // creator approves the request; after approval it opens straight away.
  const [passwordFor, setPasswordFor] = useState<DownloadRequestRow | null>(null);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [unlockedUrls, setUnlockedUrls] = useState<Record<string, string>>({});

  const handleView = (req: DownloadRequestRow) => {
    const unlocked = unlockedUrls[req.id];
    if (req.screenerPasswordRequired && !unlocked) {
      setPassword("");
      setPasswordError("");
      setPasswordFor(req);
      return;
    }
    setEmbedRequest({ ...req, screenerUrl: unlocked || req.screenerUrl });
  };

  const unlockScreener = async () => {
    if (!passwordFor) return;
    if (!password.trim()) { setPasswordError("Enter the project password."); return; }
    setUnlocking(true);
    setPasswordError("");
    try {
      const res = await fetch(`/api/v1/organizer/download-requests/${passwordFor.id}/screener`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) { setPasswordError(json?.error?.message ?? "Couldn't verify the password."); return; }
      const url: string = json.data.screenerUrl ?? "";
      setUnlockedUrls((p) => ({ ...p, [passwordFor.id]: url }));
      setEmbedRequest({ ...passwordFor, screenerUrl: url });
      setPasswordFor(null);
      setPassword("");
    } catch {
      setPasswordError("Couldn't reach the server. Please try again.");
    } finally {
      setUnlocking(false);
    }
  };

  const handleCancelRequest = async (req: DownloadRequestRow) => {
    if (!window.confirm(`Cancel the download request for "${req.project}"? The creator will be notified. You can request access again later.`)) return;
    setCancellingId(req.id);
    setActionError(null);
    try {
      const res = await fetch(`/api/v1/organizer/download-requests/${req.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setActionError({ id: req.id, message: json?.error?.message ?? "Couldn't cancel that request." });
        return;
      }
      setRequests((prev) => prev.filter((r) => r.id !== req.id));
    } catch {
      setActionError({ id: req.id, message: "Couldn't reach the server. Try again." });
    } finally {
      setCancellingId(null);
    }
  };

  const handleDownload = async (req: DownloadRequestRow) => {
    setDownloadingId(req.id);
    setDownloadError(null);
    try {
      const res = await fetch(`/api/v1/organizer/download-requests/${req.id}/download`);
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setDownloadError({ id: req.id, message: json?.error?.message ?? "Couldn't fetch the download link." });
        return;
      }
      window.open(json.data.url, "_blank");
    } catch {
      setDownloadError({ id: req.id, message: "Couldn't reach the server. Try again." });
    } finally {
      setDownloadingId(null);
    }
  };

  const loadRequests = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/organizer/download-requests")
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't load download requests.");
        setRequests(json?.data ?? []);
      })
      .catch((err) => {
        setRequests([]);
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load download requests. Please try again.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(() => { loadRequests(); }, 0);
    // Opening this page counts as having seen the creators' responses.
    fetch("/api/v1/organizer/download-requests/mark-seen", { method: "POST" })
      .then((res) => { if (res.ok) window.dispatchEvent(new Event("bz-download-approvals-seen")); })
      .catch(() => {});
    return () => clearTimeout(t);
  }, []);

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

  const filteredRequests = requests.filter((req) => {
    const matchesSearch =
      req.festival.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.project.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.creator.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      selectedStatuses.length === 0 || selectedStatuses.includes(req.status);
    return matchesSearch && matchesStatus;
  });

  const pendingCount = requests.filter((r) => r.status === "Pending").length;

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
      dot: "bg-red-500",
      badge: "bg-red-500/10 text-red-500 border-red-500/20",
    },
  } as const;

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-1">
      {/* Main Glass Panel */}
      <div className="glass rounded-2xl p-6 sm:p-8 space-y-6 bg-white dark:bg-[#060608]/90 border border-slate-200/80 dark:border-slate-800/80 shadow-2xl backdrop-blur-xl">

        {/* Title and Description */}
        <div className="space-y-2 border-b border-slate-100 dark:border-slate-850 pb-5">
          <div className="flex items-center justify-between gap-4">
            <h1 className="font-serif text-2xl font-black text-slate-900 dark:text-white leading-none">
              Download Approvals
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            Track download requests you&apos;ve sent to creators once judging is complete. The creator decides whether to grant or deny access to the source file.
          </p>
          <div className="flex items-center gap-1.5 text-[#1cac78] text-xs font-bold pt-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1cac78]" />
            <span>
              You have {pendingCount} pending download request{pendingCount !== 1 ? "s" : ""}.
            </span>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-col md:flex-row gap-4 items-end">

          {/* Status Filter Dropdown */}
          <div className="w-full md:w-72 relative" ref={dropdownRef}>
            <label className="block text-[11px] font-black text-slate-450 dark:text-slate-500 mb-2 uppercase tracking-widest">
              Filter By Status
            </label>
            <button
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

            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 right-0 mt-2 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden p-2.5 space-y-1"
                >
                  {["Pending", "Approved", "Denied"].map((status) => {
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
            <label className="block text-[11px] font-black text-slate-450 dark:text-slate-500 mb-2 uppercase tracking-widest">
              Search Projects / Creators / Festivals
            </label>
            <div className="relative">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-450 dark:text-slate-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.602 10.602Z" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by project, creator, or festival name..."
                className="w-full bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl pl-12 pr-4 py-3 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-550 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Requests Table Container with Glassmorphism */}
        <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/20 dark:bg-slate-900/10 shadow-inner">
          <table className="w-full min-w-[800px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-slate-100/50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800">
                <th className="px-6 py-4.5 text-[11px] font-black text-slate-450 dark:text-slate-400 uppercase tracking-[0.15em]">Project</th>
                <th className="px-6 py-4.5 text-[11px] font-black text-slate-450 dark:text-slate-400 uppercase tracking-[0.15em]">Creator</th>
                <th className="px-6 py-4.5 text-[11px] font-black text-slate-450 dark:text-slate-400 uppercase tracking-[0.15em]">Festival</th>
                <th className="px-6 py-4.5 text-[11px] font-black text-slate-450 dark:text-slate-400 uppercase tracking-[0.15em]">Date Requested</th>
                <th className="px-6 py-4.5 text-[11px] font-black text-slate-450 dark:text-slate-400 uppercase tracking-[0.15em]">Status</th>
                <th className="px-6 py-4.5 text-[11px] font-black text-slate-450 dark:text-slate-400 uppercase tracking-[0.15em]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <>
                  <SkeletonTableRow cols={6} />
                  <SkeletonTableRow cols={6} />
                  <SkeletonTableRow cols={6} />
                  <SkeletonTableRow cols={6} />
                </>
              ) : loadError ? (
                <tr>
                  <td colSpan={6} className="px-6 py-14 text-center">
                    <div role="alert" className="flex flex-col items-center justify-center space-y-3 max-w-sm mx-auto text-red-700 dark:text-red-300">
                      <span className="font-semibold text-sm">{loadError}</span>
                      <button type="button" onClick={loadRequests} className="btn-ghost text-xs px-4 py-1.5">Retry</button>
                    </div>
                  </td>
                </tr>
              ) : filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center text-slate-400 dark:text-slate-500">
                    <div className="flex flex-col items-center justify-center space-y-3 max-w-sm mx-auto">
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
                        </svg>
                      </div>
                      <span className="font-serif text-lg font-bold text-slate-800 dark:text-slate-200">No Records Available</span>
                      <p className="text-xs text-slate-450 leading-relaxed">
                        No download requests were found matching your selected search or status filters.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => {
                  const currentBadge = badgeConfig[req.status];
                  return (
                    <tr key={req.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-800/10 transition-all duration-200 group">
                      {/* Project Poster & Title */}
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-4">
                          <div className="relative w-12 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md group-hover:scale-102 transition-transform duration-250 bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                            {req.projectImage ? (
                              <img
                                src={req.projectImage}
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
                          <h4 className="font-serif text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-accent transition-colors leading-snug">
                            {req.project}
                          </h4>
                        </div>
                      </td>

                      {/* Creator */}
                      <td className="px-6 py-5">
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{req.creator}</span>
                      </td>

                      {/* Festival */}
                      <td className="px-6 py-5">
                        <span className="font-serif text-sm font-bold text-slate-850 dark:text-slate-200 leading-snug">
                          {req.festival}
                        </span>
                      </td>

                      {/* Date Requested */}
                      <td className="px-6 py-5">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            {req.requestedAt}
                          </span>
                          {req.respondedAt && (
                            <span className="block text-[10px] text-slate-400">
                              Resolved {req.respondedAt}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Glowing Dot Status Badge */}
                      <td className="px-6 py-5">
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold border uppercase tracking-wide ${currentBadge.badge}`}>
                          <span className={`w-1 h-1 rounded-full ${currentBadge.dot}`} />
                          {req.status}
                        </span>
                        {req.status === "Pending" && (
                          <p className="text-[10px] text-slate-400 mt-1">Awaiting creator response</p>
                        )}
                      </td>

                      {/* View / Download / Cancel Request */}
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          {(req.screenerUrl || req.screenerPasswordRequired) && (
                            <button
                              onClick={() => handleView(req)}
                              className="shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-primary/40 hover:text-accent transition-all flex items-center gap-1 whitespace-nowrap"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                              View
                            </button>
                          )}
                          {req.status === "Approved" ? (
                            <button
                              onClick={() => handleDownload(req)}
                              disabled={downloadingId === req.id}
                              className="shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-accent border border-primary/25 bg-primary/5 hover:bg-primary/10 hover:border-primary/40 transition-all flex items-center gap-1 whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                              {downloadingId === req.id ? "Preparing…" : "Download"}
                            </button>
                          ) : (
                            <button
                              onClick={() => handleCancelRequest(req)}
                              disabled={cancellingId === req.id}
                              className="shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-red-500 border border-red-500/25 bg-red-500/5 hover:bg-red-500/10 hover:border-red-500/40 transition-all flex items-center gap-1 whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                              {cancellingId === req.id ? "Cancelling…" : "Cancel Request"}
                            </button>
                          )}
                        </div>
                        {downloadError?.id === req.id && (
                          <p className="text-[10px] text-red-500 font-semibold mt-1 max-w-[220px]">{downloadError.message}</p>
                        )}
                        {actionError?.id === req.id && (
                          <p className="text-[10px] text-red-500 font-semibold mt-1 max-w-[220px]">{actionError.message}</p>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {embedRequest && (
        <VideoEmbedModal title={embedRequest.project} url={embedRequest.screenerUrl} onClose={() => setEmbedRequest(null)} />
      )}
      {passwordFor && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPasswordFor(null)}>
          <form
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-xl shadow-2xl p-5 border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => { e.preventDefault(); unlockScreener(); }}
          >
            <h3 className="font-serif font-black text-slate-900 dark:text-white text-base">Password required</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-3">
              &ldquo;{passwordFor.project}&rdquo; is password protected. Enter the password to view it, or wait for the creator to approve your request.
            </p>
            <input
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Project password"
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary"
            />
            {passwordError && <p className="text-xs text-red-500 font-semibold mt-2">{passwordError}</p>}
            <div className="flex justify-end gap-2 mt-4">
              <button type="button" onClick={() => setPasswordFor(null)} className="px-3 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">Cancel</button>
              <button type="submit" disabled={unlocking} className="btn-red px-3 py-2 rounded-lg text-xs font-bold disabled:opacity-60">{unlocking ? "Verifying…" : "Unlock & View"}</button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}
