"use client";

import { useState, useEffect } from "react";
import { SkeletonList } from "./Skeleton";
import { downloadResultLetterPdf } from "@/lib/result-letter-pdf";

interface ResultItem {
  id: string;
  project: string;
  festival: string;
  result: string;
  certificate: string;
  certificateUrl?: string | null;
  date: string;
  posterUrl?: string;
}

function ResultsPanel() {
  const [results, setResults] = useState<ResultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/submissions/results")
      .then((res) => res.json().catch(() => null).then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !Array.isArray(json?.data)) {
          setResults([]);
          setLoadError(json?.error?.message ?? "Could not load results.");
          return;
        }
        setResults(json.data);
      })
      .catch(() => {
        setResults([]);
        setLoadError("Could not load results.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  // Filter & Search States
  const [activeFilter, setActiveFilter] = useState<"all" | "published" | "certificates" | "pending">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [yearFilter, setYearFilter] = useState("All");
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [isLimitDropdownOpen, setIsLimitDropdownOpen] = useState(false);

  // Modal / Selection State
  const [downloadResult, setDownloadResult] = useState<ResultItem | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const [activePreviewId, setActivePreviewId] = useState<string | null>(null);
  const [downloadType, setDownloadType] = useState<"result" | "certificate">("result");

  const getModalFiles = (item: ResultItem) => {
    const list = [];
    if (item.result !== "Pending") {
      list.push({
        id: "result-letter",
        name: `Result Letter (${item.result})`,
        type: "pdf" as const,
      });
    }
    if (item.certificate === "Available" && item.certificateUrl) {
      list.push({
        id: "certificate",
        name: "Official Certificate",
        type: "image" as const,
      });
    }
    return list;
  };

  const certificateExtension = (url: string) => {
    const match = /^data:image\/([a-zA-Z0-9+.-]+)/.exec(url);
    const subtype = match?.[1] ?? "png";
    return subtype === "svg+xml" ? "svg" : subtype;
  };

  const handleDownload = async () => {
    if (selectedFiles.length === 0 || !downloadResult) return;
    setIsDownloading(true);

    const files = getModalFiles(downloadResult);
    const namePrefix = downloadResult.festival.replace(/\s+/g, "_");

    for (const fileId of selectedFiles) {
      const file = files.find((f) => f.id === fileId);
      if (!file) continue;

      if (file.id === "certificate" && downloadResult.certificateUrl) {
        const a = document.createElement("a");
        a.href = downloadResult.certificateUrl;
        a.download = `${namePrefix}_Official_Certificate.${certificateExtension(downloadResult.certificateUrl)}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else if (file.id === "result-letter") {
        await downloadResultLetterPdf({
          projectTitle: downloadResult.project,
          festivalName: downloadResult.festival,
          result: downloadResult.result,
          date: downloadResult.date,
          submissionId: downloadResult.id,
        });
      }
    }

    setIsDownloading(false);
    setDownloadResult(null);
    setActivePreviewId(null);
  };

  const publishedCount = results.filter(r => r.result !== "Pending").length;
  const certificateCount = results.filter(r => r.certificate === "Available").length;
  const pendingCount = results.filter(r => r.result === "Pending").length;

  const allYears = [
    "All",
    ...Array.from(
      new Set(
        results
          .map((r) => (r.date.match(/\d{4}/) || [])[0])
          .filter((y): y is string => !!y)
      )
    ).sort((a, b) => Number(b) - Number(a)),
  ];

  const allStatuses = [
    "All",
    "Selected",
    "Not Selected",
    "Award/Prize Winner",
    "Nominee",
    "Finalist",
    "Semi-Finalist",
    "Honorable Mention",
    "Pending",
  ];

  const getStatusColorClass = (s: string) => {
    switch (s) {
      case "All":
        return "text-accent";
      case "Selected":
        return "text-[#1cac78]";
      case "Not Selected":
        return "text-slate-400";
      case "Winner":
      case "Award/Prize Winner":
        return "text-accent";
      case "Semi-Finalist":
        return "text-amber-500";
      case "Finalist":
        return "text-blue-500";
      case "Nominee":
        return "text-amber-500";
      case "Honorable Mention":
        return "text-pink-500";
      case "Pending":
        return "text-slate-500 dark:text-slate-400";
      default:
        return "text-slate-600 dark:text-slate-350";
    }
  };

  const getStatusBgClass = (s: string, isSelected: boolean) => {
    if (isSelected) {
      switch (s) {
        case "All":
          return "bg-primary/10";
        case "Selected":
          return "bg-[#1cac78]/10";
        case "Not Selected":
          return "bg-slate-400/10";
        case "Winner":
        case "Award/Prize Winner":
          return "bg-primary/10";
        case "Semi-Finalist":
          return "bg-amber-500/10";
        case "Finalist":
          return "bg-blue-500/10";
        case "Nominee":
          return "bg-amber-500/10";
        case "Honorable Mention":
          return "bg-pink-500/10";
        case "Pending":
          return "bg-slate-500/10";
        default:
          return "bg-slate-500/10";
      }
    }
    switch (s) {
      case "All":
        return "hover:bg-primary/5";
      case "Selected":
        return "hover:bg-[#1cac78]/5";
      case "Not Selected":
        return "hover:bg-slate-400/5";
      case "Winner":
      case "Award/Prize Winner":
        return "hover:bg-primary/5";
      case "Semi-Finalist":
        return "hover:bg-amber-500/5";
      case "Finalist":
        return "hover:bg-blue-500/5";
      case "Nominee":
        return "hover:bg-amber-500/5";
      case "Honorable Mention":
        return "hover:bg-pink-500/5";
      case "Pending":
        return "hover:bg-slate-500/5";
      default:
        return "hover:bg-slate-500/5";
    }
  };

  const getStatusIcon = (status: string, className = "w-3.5 h-3.5") => {
    switch (status) {
      case "All":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        );
      case "Selected":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499c.195-.49.886-.49 1.08 0l2.22 5.507 5.922.36c.53.033.74.686.345 1.054l-4.43 4.148 1.3 5.828c.116.52-.452.928-.908.647L12 18.27l-5.068 2.766c-.456.28-.103-.84.673l1.301-5.83-4.43-4.147c-.395-.368-.186-1.021.345-1.054l5.922-.36 2.22-5.507z" />
          </svg>
        );
      case "Not Selected":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636L5.636 18.364" />
          </svg>
        );
      case "Winner":
      case "Award/Prize Winner":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15a3 3 0 100-6 3 3 0 000 6zm0 0v6M9 21h6M4 9h16" />
          </svg>
        );
      case "Finalist":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 3H6.75A2.25 2.25 0 004.5 5.25v16.5L12 16.5l7.5 5.25V5.25A2.25 2.25 0 0017.25 3z" />
            <path fill="currentColor" d="M12 8.5l.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.8-1.6.8.3-1.8-1.3-1.2 1.8-.3z" />
          </svg>
        );
      case "Semi-Finalist":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 3H6.75A2.25 2.25 0 004.5 5.25v16.5L12 16.5l7.5 5.25V5.25A2.25 2.25 0 0017.25 3z" />
            <path fill="currentColor" d="M12 8.5l.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.8-1.6.8.3-1.8-1.3-1.2 1.8-.3z" />
          </svg>
        );
      case "Nominee":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <rect x="4" y="4" width="16" height="16" rx="2.5" />
            <path fill="currentColor" d="M12 8l.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" />
          </svg>
        );
      case "Honorable Mention":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path fill="currentColor" stroke="none" d="M12 9.2c-.4-.7-1.2-.9-1.8-.5-.6.4-.8 1.2-.3 1.8l2.1 2.8 2.1-2.8c.5-.6.3-1.4-.3-1.8-.6-.4-1.4-.2-1.8.5z" />
          </svg>
        );
      case "Pending":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3" />
          </svg>
        );
      default:
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
          </svg>
        );
    }
  };

  // Coordinated Filter Logic
  const filteredResults = results.filter((r) => {
    // 1. Search Query Filter
    const matchesSearch =
      r.project.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.festival.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    // 2a. Year Filter
    if (yearFilter !== "All") {
      const resultYear = (r.date.match(/\d{4}/) || [])[0];
      if (resultYear !== yearFilter) return false;
    }

    // 2. Dropdown Status Filter
    if (statusFilter !== "All") {
      const target = statusFilter.toLowerCase();
      const actual = r.result.toLowerCase();

      // If filtering by Winner or Award/Prize Winner, both should match "winner" or "award/prize winner"
      const isWinnerFilter = target === "winner" || target === "award/prize winner";
      const isWinnerResult = actual === "winner" || actual === "award/prize winner";

      if (isWinnerFilter) {
        if (!isWinnerResult) return false;
      } else {
        if (actual !== target) return false;
      }
    }

    // 3. Stats Box Filter
    if (activeFilter === "published") {
      if (r.result === "Pending") return false;
    } else if (activeFilter === "certificates") {
      if (r.certificate !== "Available") return false;
    } else if (activeFilter === "pending") {
      if (r.result !== "Pending") return false;
    }

    return true;
  });

  const totalItems = filteredResults.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);

  const paginatedResults = filteredResults.slice(startIndex, endIndex);

  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6">
        <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-1">Results and Certificates</h2>
        <p className="text-sm text-slate-400 mb-6">Auto-generated certificates and result tracking for all your submissions.</p>

        {/* Clickable Stat Filter Boxes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { id: "published" as const, label: "Published Results", value: publishedCount },
            { id: "pending" as const, label: "Pending Results", value: pendingCount },
            { id: "certificates" as const, label: "Certificates Issues", value: certificateCount }
          ].map((s) => {
            const isActive = activeFilter === s.id;
            return (
              <div
                key={s.label}
                onClick={() => {
                  setActiveFilter(activeFilter === s.id ? "all" : s.id);
                  setStatusFilter("All"); // Reset dropdown status filter when using stats boxes
                  setCurrentPage(1);
                }}
                className={`glass rounded-lg p-4 text-center cursor-pointer select-none transition-all active:scale-[0.97] duration-150 border ${isActive
                  ? "!border-primary"
                  : "border-slate-200 dark:border-slate-800 hover:border-primary/35 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  }`}
              >
                <p className="text-2xl font-black text-accent">{s.value}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mt-0.5">{s.label}</p>
              </div>
            );
          })}
        </div>

        {/* Controls Bar: Search & Status Dropdown */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6 relative">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              placeholder="Search results by project or festival name..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50/50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 rounded-lg pl-9 pr-8 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all"
            />
            <svg className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Filter Dropdowns: Year + Status */}
          <div className="flex items-center gap-3 shrink-0">
          {/* Year Dropdown */}
          <div className="relative shrink-0">
            <button
              onClick={() => setIsYearDropdownOpen(!isYearDropdownOpen)}
              className="w-full sm:w-32 text-left text-xs font-bold px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 flex items-center justify-between gap-2.5 hover:border-primary/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-medium">Year:</span>
                <span className="font-black text-accent whitespace-nowrap">{yearFilter}</span>
              </div>
              <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isYearDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {isYearDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setIsYearDropdownOpen(false)}
                />
                <div className="absolute left-0 mt-1.5 w-full sm:w-32 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 shadow-lg p-1 z-40 max-h-64 overflow-y-auto no-scrollbar">
                  {allYears.map((y) => (
                    <button
                      key={y}
                      onClick={() => {
                        setYearFilter(y);
                        setIsYearDropdownOpen(false);
                        setCurrentPage(1);
                      }}
                      className={`w-full text-left text-xs px-3.5 py-2 rounded-md font-semibold transition-colors cursor-pointer ${yearFilter === y
                        ? "bg-primary/10 text-accent font-black"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }`}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Status Dropdown */}
          <div className="relative shrink-0">
            <button
              onClick={() => setIsStatusDropdownOpen(!isStatusDropdownOpen)}
              className="w-full sm:w-56 text-left text-xs font-bold px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 flex items-center justify-between gap-2.5 hover:border-primary/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-medium">Status:</span>
                {getStatusIcon(statusFilter, `w-3.5 h-3.5 shrink-0 ${getStatusColorClass(statusFilter)}`)}
                <span className={`font-black whitespace-nowrap ${getStatusColorClass(statusFilter)}`}>{statusFilter}</span>
              </div>
              <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isStatusDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {isStatusDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setIsStatusDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-1.5 w-full sm:w-56 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 shadow-lg p-1 z-40 max-h-64 overflow-y-auto no-scrollbar">
                  {allStatuses.map((f) => (
                    <button
                      key={f}
                      onClick={() => {
                        setStatusFilter(f);
                        setActiveFilter("all"); // Clear top stat box filter when using dropdown filter
                        setIsStatusDropdownOpen(false);
                        setCurrentPage(1);
                      }}
                      className={`w-full text-left text-xs px-3.5 py-2 rounded-md font-semibold transition-colors flex items-center gap-2 cursor-pointer ${statusFilter === f
                        ? `${getStatusBgClass(f, true)} ${getStatusColorClass(f)} font-black`
                        : `${getStatusColorClass(f)} ${getStatusBgClass(f, false)}`
                        }`}
                    >
                      {getStatusIcon(f, "w-3.5 h-3.5 shrink-0")}
                      {f}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          </div>
        </div>

        {/* Results List */}
        {loading ? (
          <SkeletonList rows={5} />
        ) : loadError ? (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
            <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
            <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
          </div>
        ) : paginatedResults.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800/50 flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">No results found</p>
            <p className="text-xs text-slate-400 mt-1">Try adjusting your search query or status filter.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {paginatedResults.map((r) => {
              const posterUrl = r.posterUrl;
              return (
                <div key={r.id} className="flex items-stretch rounded-lg bg-slate-50/60 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800/60 hover:border-primary/20 hover:bg-primary/4 transition-all overflow-hidden group">
                  {/* Poster Thumbnail */}
                  <div className="w-16 self-stretch shrink-0 bg-slate-100 dark:bg-slate-800 border-r border-slate-100 dark:border-slate-800/60 flex items-center justify-center relative overflow-hidden">
                    {posterUrl ? (
                      <img src={posterUrl} alt={r.project} className="w-full h-full object-cover" />
                    ) : (
                      <svg className="w-5 h-5 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                      </svg>
                    )}
                  </div>

                  {/* Info & Actions Area */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3 pl-4 flex-1 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className={`font-bold text-sm ${r.result === "Not Selected" ? "text-slate-500 dark:text-slate-400 font-semibold" : "text-slate-800 dark:text-white"}`}>{r.project}</p>
                        <span className={`inline-flex items-center gap-1 shrink-0 px-2 py-0.5 rounded-full text-[10px] font-black ${getStatusBgClass(r.result, true)} ${getStatusColorClass(r.result)}`}>
                          {getStatusIcon(r.result, "w-3 h-3 shrink-0")}
                          {r.result}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">{r.festival} · {r.date}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 justify-between sm:justify-end w-full sm:w-auto mt-2 sm:mt-0">
                      <div className="shrink-0 flex items-center gap-2">
                        {r.result !== "Pending" && (
                          <button
                            onClick={() => {
                              setDownloadResult(r);
                              setSelectedFiles(["result-letter"]);
                              setActivePreviewId("result-letter");
                              setDownloadType("result");
                            }}
                            className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 hover:border-primary/40 rounded-lg text-[10px] sm:text-[11px] font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900/50 hover:text-accent hover:bg-primary/5 transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            Result
                          </button>
                        )}
                        {r.certificate === "Available" && (
                          <button
                            onClick={() => {
                              setDownloadResult(r);
                              setSelectedFiles(["certificate"]);
                              setActivePreviewId("certificate");
                              setDownloadType("certificate");
                            }}
                            className="px-3 py-1.5 bg-primary/15 hover:bg-primary/25 text-accent dark:text-[#38bdf8] border border-primary/20 hover:border-primary/40 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            Certificate
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        {totalItems > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
              {/* Show items label */}
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing <span className="font-bold text-slate-800 dark:text-slate-200">{startIndex + 1}</span> to{" "}
                <span className="font-bold text-slate-800 dark:text-slate-200">{endIndex}</span> of{" "}
                <span className="font-bold text-slate-800 dark:text-slate-200">{totalItems}</span> results
              </p>

              {/* Limit selector */}
              <div className="relative shrink-0">
                <button
                  onClick={() => setIsLimitDropdownOpen(!isLimitDropdownOpen)}
                  className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:border-primary/40 transition-colors cursor-pointer"
                >
                  <span className="text-slate-400 font-medium">Show:</span>
                  <span className="text-accent">{itemsPerPage}</span>
                  <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isLimitDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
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
                      {[2, 5, 10, 20].map((limit) => (
                        <button
                          key={limit}
                          onClick={() => {
                            setItemsPerPage(limit);
                            setCurrentPage(1);
                            setIsLimitDropdownOpen(false);
                          }}
                          className={`w-full text-left text-xs px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${itemsPerPage === limit
                            ? "bg-primary/10 text-accent font-bold"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"
                            }`}
                        >
                          {limit} items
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
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                </svg>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setCurrentPage(p)}
                  className={`min-w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition-all cursor-pointer ${activePage === p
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
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Download Dialog Modal */}
      {downloadResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-3xl bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
                  {downloadType === "result" ? "Download Result" : "Download Certificate"}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{downloadResult.festival} · {downloadResult.project}</p>
              </div>
              <button
                onClick={() => setDownloadResult(null)}
                disabled={isDownloading}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left Column: Selection & Format */}
              <div className="space-y-5">
                {/* Asset Selection */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">Select Assets</label>
                    <button
                      type="button"
                      onClick={() => {
                        const modalFiles = getModalFiles(downloadResult);
                        if (selectedFiles.length === modalFiles.length) {
                          setSelectedFiles([]);
                        } else {
                          setSelectedFiles(modalFiles.map(f => f.id));
                        }
                      }}
                      className="text-[10px] font-bold text-accent hover:underline cursor-pointer"
                    >
                      {selectedFiles.length === getModalFiles(downloadResult).length ? "Deselect All" : "Select All"}
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {getModalFiles(downloadResult).map((file) => {
                      const isChecked = selectedFiles.includes(file.id);
                      const isActive = activePreviewId === file.id;
                      return (
                        <div
                          key={file.id}
                          onMouseEnter={() => setActivePreviewId(file.id)}
                          onClick={() => {
                            setActivePreviewId(file.id);
                            if (isChecked) {
                              setSelectedFiles(selectedFiles.filter(id => id !== file.id));
                            } else {
                              setSelectedFiles([...selectedFiles, file.id]);
                            }
                          }}
                          className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${isActive
                            ? "border-primary bg-primary/5 dark:bg-primary/10"
                            : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                            }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              readOnly
                              className="rounded border-slate-300 dark:border-slate-700 text-accent focus:ring-primary pointer-events-none"
                            />
                            <div className="min-w-0">
                              <p className={`text-xs font-bold truncate ${isActive ? "text-accent" : "text-slate-800 dark:text-white"}`}>{file.name}</p>
                              <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">{file.type}</p>
                            </div>
                          </div>

                          {/* Tiny thumbnail */}
                          <div className="w-8 h-8 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                            {file.id === "certificate" && downloadResult.certificateUrl ? (
                              <img src={downloadResult.certificateUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* Right Column: Full Preview Panel */}
              <div className="flex flex-col h-full justify-between bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-200/60 dark:border-slate-800/80 p-4 min-h-[300px]">
                <div className="text-center pb-2 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-[10px] font-black text-accent uppercase tracking-wider">Asset Preview</span>
                </div>
                <div className="flex-1 flex items-center justify-center py-4">
                  {activePreviewId === "certificate" && downloadResult.certificateUrl ? (
                    <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden shadow-md border border-slate-200 dark:border-slate-800 bg-black flex items-center justify-center animate-fadeIn">
                      <img
                        src={downloadResult.certificateUrl}
                        alt="Certificate preview"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : activePreviewId === "result-letter" ? (
                    <div className="w-full aspect-[4/3] rounded-lg border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center gap-2 animate-fadeIn">
                      <svg className="w-10 h-10 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-[10px] text-slate-400">Generated as a PDF on download</p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">Select an asset to view preview</p>
                  )}
                </div>
                <div className="text-center pt-2">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                    {activePreviewId === "result-letter" ? `Result Letter (${downloadResult.result})` : "Official Certificate"}
                  </p>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">
                    {activePreviewId ? `${activePreviewId === "result-letter" ? "pdf" : "image"} asset` : ""}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/60">
              <button
                type="button"
                onClick={() => setDownloadResult(null)}
                disabled={isDownloading}
                className="btn-ghost text-xs px-4 py-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={isDownloading || selectedFiles.length === 0}
                className="btn-red text-xs px-5 py-2 flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isDownloading ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Downloading...
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download ({selectedFiles.length})
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ResultsPanel;
