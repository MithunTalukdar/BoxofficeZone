"use client";

import { useState, useEffect } from "react";
import { SkeletonList } from "./Skeleton";

interface LaurelFile {
  id: string;
  name: string;
  type: "image" | "pdf";
  url: string;
}

interface Laurel {
  id: string;
  festival: string;
  festivalLogo: string | null;
  award: string; //optional
  project: string;
  date: string;
  status: string;
  color: string;
  files: LaurelFile[];
}

function LaurelsPanel() {
  const [laurels, setLaurels] = useState<Laurel[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/submissions/laurels")
      .then((res) => res.json().catch(() => null).then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !Array.isArray(json?.data)) {
          setLaurels([]);
          setLoadError(json?.error?.message ?? "Could not load laurels.");
          return;
        }
        setLaurels(json.data);
      })
      .catch(() => {
        setLaurels([]);
        setLoadError("Could not load laurels.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const statusStyle: Record<string, string> = {
    Available: "bg-[#1cac78]/10 text-[#1cac78]",
    Downloaded: "bg-slate-400/10 text-slate-400",
    Pending: "bg-amber-500/10 text-amber-500",
    "Not Available": "bg-[#e22635]/10 text-[#e22635]",
  };

  // Modal / Selection State
  const [downloadLaurel, setDownloadLaurel] = useState<Laurel | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const [activePreviewId, setActivePreviewId] = useState<string | null>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Available" | "Pending" | "Not Available">("All");
  const [yearFilter, setYearFilter] = useState("All");
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20); // Default to 2 items per page to show pages
  const [isLimitDropdownOpen, setIsLimitDropdownOpen] = useState(false);

  const allYears = [
    "All",
    ...Array.from(new Set(laurels.map(l => (l.date.match(/\d{4}/) || [])[0]).filter((y): y is string => !!y)))
      .sort((a, b) => Number(b) - Number(a)),
  ];

  const filteredLaurels = laurels.filter((l) => {
    const matchesSearch =
      l.festival.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.project.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || l.status.toLowerCase() === statusFilter.toLowerCase();

    const matchesYear =
      yearFilter === "All" || (l.date.match(/\d{4}/) || [])[0] === yearFilter;

    return matchesSearch && matchesStatus && matchesYear;
  });

  const totalItems = filteredLaurels.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const paginatedLaurels = filteredLaurels.slice(startIndex, endIndex);

  const handleDownload = () => {
    if (selectedFiles.length === 0 || !downloadLaurel) return;
    setIsDownloading(true);

    selectedFiles.forEach((fileId) => {
      const file = downloadLaurel.files.find((f) => f.id === fileId);
      if (!file) return;
      const filename = `${downloadLaurel.festival.replace(/\s+/g, "_")}_${file.name.replace(/\s+/g, "_")}.svg`;
      const a = document.createElement("a");
      a.href = file.url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    });

    setIsDownloading(false);
    setDownloadLaurel(null);
    setActivePreviewId(null);
  };

  const activeFile = downloadLaurel?.files.find((f) => f.id === activePreviewId);

  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6">
        <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-1">Download Laurels</h2>
        <p className="text-sm text-slate-400 mb-6">Receive, check status, and download your earned festival laurels.</p>

        {/* Filters and Search Bar */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          {/* Search Input */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Search by festival or project name..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
            />
          </div>

          {/* Year Filter */}
          <div className="relative shrink-0">
            <button
              onClick={() => setIsYearDropdownOpen(!isYearDropdownOpen)}
              className="px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500 hover:border-slate-350 dark:hover:border-slate-750 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <span className="text-slate-400 font-medium">Year:</span>
              <span className="text-accent">{yearFilter}</span>
              <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isYearDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {isYearDropdownOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setIsYearDropdownOpen(false)} />
                <div className="absolute left-0 mt-1.5 w-28 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 shadow-lg p-1 z-40 max-h-64 overflow-y-auto no-scrollbar">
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

          {/* Status Filter */}
          <div className="flex gap-2 flex-wrap">
            {(["All", "Available", "Pending", "Not Available"] as const).map((status) => (
              <button
                key={status}
                onClick={() => {
                  setStatusFilter(status);
                  setCurrentPage(1);
                }}
                className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${statusFilter === status
                  ? "bg-primary/10 text-accent border-primary/35"
                  : "border-slate-200 dark:border-slate-800 text-slate-500 hover:border-slate-350 dark:hover:border-slate-750 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <SkeletonList rows={4} />
        ) : loadError ? (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
            <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
            <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
          </div>
        ) : filteredLaurels.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800/50 flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">No laurels found</p>
            <p className="text-xs text-slate-400 mt-1">Try adjusting your search query or status filter.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {paginatedLaurels.map((l) => (
                <div key={l.id} className="glass rounded-lg p-5 card-hover relative overflow-hidden">
                  <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${l.color}`} />
                  <div className="flex items-start gap-4">
                    {/* Festival logo (falls back to the star mark if the festival hasn't set one) */}
                    <div className={`w-20 h-20 rounded-xl overflow-hidden shrink-0 shadow-md ${l.festivalLogo ? "bg-white" : `bg-gradient-to-br ${l.color} flex items-center justify-center`}`}>
                      {l.festivalLogo ? (
                        <img src={l.festivalLogo} alt={l.festival} className="w-full h-full object-cover" />
                      ) : (
                        <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" /></svg>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-0.5">{l.award}</p>
                      <p className="font-bold text-slate-800 dark:text-white text-sm leading-tight">{l.festival}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Project: {l.project}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Date Issue : {l.date}</p>
                      <div className="flex items-center gap-2 mt-3">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg ${statusStyle[l.status]}`}>{l.status}</span>
                        {l.status === "Available" && (
                          <button
                            onClick={() => {
                              setDownloadLaurel(l);
                              setSelectedFiles(l.files.map(f => f.id));
                              setActivePreviewId(l.files[0]?.id || null);
                            }}
                            className="btn-red text-[10px] px-3 py-1 flex items-center gap-1"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            Download
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            {filteredLaurels.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 border-t border-slate-100 dark:border-slate-800/80 pt-5">
                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
                  {/* Show items label */}
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Showing <span className="font-bold text-slate-800 dark:text-slate-200">{startIndex + 1}</span> to{" "}
                    <span className="font-bold text-slate-800 dark:text-slate-200">{endIndex}</span> of{" "}
                    <span className="font-bold text-slate-800 dark:text-slate-200">{totalItems}</span> laurels
                  </p>

                  {/* Limit selector */}
                  <div className="relative shrink-0">
                    <button
                      onClick={() => setIsLimitDropdownOpen(!isLimitDropdownOpen)}
                      className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:border-primary/40 transition-colors cursor-pointer"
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
                          {[2, 5, 10, 20, 50, 100].map((limit) => (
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
                              {limit} laurels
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
          </>
        )}
      </div>

      {/* Download Dialog Modal */}
      {downloadLaurel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-3xl bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Download Laurel Assets</h3>
                <p className="text-xs text-slate-400 mt-0.5">{downloadLaurel.festival}</p>
              </div>
              <button
                onClick={() => setDownloadLaurel(null)}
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
                        if (selectedFiles.length === downloadLaurel.files.length) {
                          setSelectedFiles([]);
                        } else {
                          setSelectedFiles(downloadLaurel.files.map(f => f.id));
                        }
                      }}
                      className="text-[10px] font-bold text-accent hover:underline"
                    >
                      {selectedFiles.length === downloadLaurel.files.length ? "Deselect All" : "Select All"}
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {downloadLaurel.files.map((file) => {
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
                            <img src={file.url} className="w-full h-full object-cover" alt="" />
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
                  {activeFile ? (
                    <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden shadow-md border border-slate-200 dark:border-slate-800 bg-black flex items-center justify-center">
                      <img
                        src={activeFile.url}
                        alt={activeFile.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">Select an asset to view preview</p>
                  )}
                </div>
                <div className="text-center pt-2">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                    {activeFile ? activeFile.name : ""}
                  </p>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">
                    {activeFile ? `${activeFile.type} asset` : ""}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/60">
              <button
                type="button"
                onClick={() => setDownloadLaurel(null)}
                disabled={isDownloading}
                className="btn-ghost text-xs px-4 py-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={isDownloading || selectedFiles.length === 0}
                className="btn-red text-xs px-5 py-2 flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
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

export default LaurelsPanel;
