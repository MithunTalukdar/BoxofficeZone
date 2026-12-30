"use client";

import { useState, useEffect, Fragment } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { NavSection } from "./types";
import { SkeletonTableRow } from "./Skeleton";
import { QUALIFYING_SELECTION_STATUSES, normalizeSelectionStatusLabel } from "@/lib/submission-status";
import { useUser } from "@/context/UserContext";
import { downloadInvoicePdf } from "@/lib/invoice-pdf";
import { exportCsv, exportXls, exportPdf } from "./transactionsShared";
import CoverLetterModal from "@/components/CoverLetterModal";
import SubmissionFormAnswersModal from "@/components/submissions/SubmissionFormAnswersModal";
import type { SubmissionFormAnswerSnapshot } from "@/lib/submission-form-config";

function SubmissionsPanel({ onNavigate }: { onNavigate?: (section: NavSection) => void } = {}) {
  const { user } = useUser();
  const [filter, setFilter] = useState("All");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [yearFilter, setYearFilter] = useState("All");
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportDateRange, setExportDateRange] = useState("Last 30 days");
  const [exportType, setExportType] = useState("CSV");
  const [isDateRangeDropdownOpen, setIsDateRangeDropdownOpen] = useState(false);
  const [customDateFrom, setCustomDateFrom] = useState("");
  const [customDateTo, setCustomDateTo] = useState("");
  const [exportError, setExportError] = useState("");

  const [showArchived, setShowArchived] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [isLimitDropdownOpen, setIsLimitDropdownOpen] = useState(false);

  const allStatuses = [
    "All",
    "Under Review",
    "In Consideration",
    "Disqualified",
    "Withdrawn",
    "Selected",
    "Not Selected",
    "Award/Prize Winner",
    "Nominee",
    "Finalist",
    "Semi-Finalist",
    "Quarter-Finalist",
    "Group Stage",
    "Honorable Mention",
    "Undecided",
  ];

  const getStatusColorClass = (status: string) => {
    switch (status) {
      case "All":
        return "text-accent";
      case "In Consideration":
        return "text-[#16a34a]";
      case "Incomplete":
        return "text-[#b45309]";
      case "Disqualified":
        return "text-[#dc2626]";
      case "Withdrawn":
        return "text-[#475569] dark:text-[#94a3b8]";
      case "Under Review":
      case "Undecided":
        return "text-[#2563eb]";
      case "Selected":
        return "text-[#0d9488]";
      case "Not Selected":
        return "text-[#dc2626]";
      case "Award/Prize Winner":
      case "Award Winner":
        return "text-[#ca8a04]";
      case "Finalist":
        return "text-[#2563eb]";
      case "Semi-Finalist":
        return "text-[#be123c]";
      case "Quarter-Finalist":
        return "text-[#7c3aed]";
      case "Group Stage":
        return "text-[#0891b2]";
      case "Nominee":
        return "text-[#b45309]";
      case "Honorable Mention":
        return "text-[#db2777]";
      default:
        return "text-[#475569]";
    }
  };

  const getStatusBgClass = (status: string, isSelected: boolean) => {
    if (isSelected) {
      switch (status) {
        case "All":
          return "bg-primary/10";
        case "In Consideration":
          return "bg-[#16a34a]/10";
        case "Incomplete":
          return "bg-[#b45309]/10";
        case "Disqualified":
          return "bg-[#dc2626]/10";
        case "Withdrawn":
          return "bg-[#475569]/10";
        case "Under Review":
        case "Undecided":
          return "bg-[#2563eb]/10";
        case "Selected":
          return "bg-[#0d9488]/10";
        case "Not Selected":
          return "bg-[#dc2626]/10";
        case "Award/Prize Winner":
        case "Award Winner":
          return "bg-[#ca8a04]/10";
        case "Finalist":
          return "bg-[#2563eb]/10";
        case "Semi-Finalist":
          return "bg-[#be123c]/10";
        case "Quarter-Finalist":
          return "bg-[#7c3aed]/10";
        case "Group Stage":
          return "bg-[#0891b2]/10";
        case "Nominee":
          return "bg-[#b45309]/10";
        case "Honorable Mention":
          return "bg-[#db2777]/10";
        default:
          return "bg-slate-500/10";
      }
    }
    switch (status) {
      case "All":
        return "hover:bg-primary/5";
      case "In Consideration":
        return "hover:bg-[#16a34a]/5";
      case "Incomplete":
        return "hover:bg-[#b45309]/5";
      case "Disqualified":
        return "hover:bg-[#dc2626]/5";
      case "Withdrawn":
        return "hover:bg-[#475569]/5";
      case "Under Review":
      case "Undecided":
        return "hover:bg-[#2563eb]/5";
      case "Selected":
        return "hover:bg-[#0d9488]/5";
      case "Not Selected":
        return "hover:bg-[#dc2626]/5";
      case "Award/Prize Winner":
      case "Award Winner":
        return "hover:bg-[#ca8a04]/5";
      case "Finalist":
        return "hover:bg-[#2563eb]/5";
      case "Semi-Finalist":
        return "hover:bg-[#be123c]/5";
      case "Quarter-Finalist":
        return "hover:bg-[#7c3aed]/5";
      case "Group Stage":
        return "hover:bg-[#0891b2]/5";
      case "Nominee":
        return "hover:bg-[#b45309]/5";
      case "Honorable Mention":
        return "hover:bg-[#db2777]/5";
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
      case "In Consideration":
        return (
          <svg className={`${className} fill-current`} viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
          </svg>
        );
      case "Incomplete":
        return (
          <svg className={`${className} fill-current`} viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
          </svg>
        );
      case "Disqualified":
        return (
          <svg className={`${className} fill-current`} viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
          </svg>
        );
      case "Withdrawn":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path d="M7 17L17 7M5 12L12 5M12 19L19 12" />
          </svg>
        );
      case "Under Review":
      case "Undecided":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 2v6a4 4 0 002 3.46l.04.02a4 4 0 010 6.94l-.04.02A4 4 0 006 22h12a4 4 0 002-3.56l-.04-.02a4 4 0 010-6.94l.04-.02A4 4 0 0018 8V2H6z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12h12M8 6h8M8 18h8" />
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
      case "Award/Prize Winner":
      case "Award Winner":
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
      case "Quarter-Finalist":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 3H6.75A2.25 2.25 0 004.5 5.25v16.5L12 16.5l7.5 5.25V5.25A2.25 2.25 0 0017.25 3z" />
            <path fill="currentColor" d="M12 8.5l.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.8-1.6.8.3-1.8-1.3-1.2 1.8-.3z" />
          </svg>
        );
      case "Group Stage":
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h6M4 12h6M4 18h6M14 9h6M14 15h6M10 9v6h4M20 12h-6" />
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
      default:
        return (
          <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
          </svg>
        );
    }
  };

  interface CreatorSubmission {
    id: string; project: string; festival: string; submitted: string; status: string; fee: string; currencySymbol: string;
    category: string; categoryFees: { name: string; amount: number; note?: string }[]; totalPaid: number;
    trackingNumber: string; posterColor: string; location: string; email: string;
    website: string; eventDate: string; notificationDate: string; deadlineLabel: string; deadlineDate: string; isArchived: boolean;
    statusNote: string;
    // A withdrawal request (from either side) pending admin review — the
    // submission's real status/fields don't change until that resolves, so
    // this is tracked separately (see docs/refund-system-plan.md §5.2).
    withdrawalPending: boolean;
    withdrawalClosed?: boolean;
    // Optional pitch note from checkout — null if the creator skipped it,
    // in which case they can still add one via the Cover Letter modal below.
    coverLetter: string | null;
    // Answers to the festival's own Submission Form, if it had one — a
    // separate system from the cover letter above.
    submissionFormAnswers: SubmissionFormAnswerSnapshot[] | null;
  }

  const [submissions, setSubmissions] = useState<CreatorSubmission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const loadSubmissions = async () => {
    setLoadingSubmissions(true);
    setLoadError("");
    try {
      const res = await fetch("/api/v1/submissions/me");
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't load your submissions.");
      setSubmissions(json?.data ?? []);
    } catch (err) {
      setSubmissions([]);
      setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load your submissions. Please try again.");
    } finally {
      setLoadingSubmissions(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => { void loadSubmissions(); }, 0);
    return () => clearTimeout(t);
  }, []);

  const [reviewModalSub, setReviewModalSub] = useState<(typeof submissions)[number] | null>(null);
  const [withdrawModalSub, setWithdrawModalSub] = useState<(typeof submissions)[number] | null>(null);
  const [coverLetterModalSub, setCoverLetterModalSub] = useState<(typeof submissions)[number] | null>(null);
  const [submissionFormModalSub, setSubmissionFormModalSub] = useState<(typeof submissions)[number] | null>(null);
  const [withdrawReason, setWithdrawReason] = useState("");
  const [withdrawStep, setWithdrawStep] = useState<"confirm" | "done">("confirm");
  const [newName, setNewName] = useState("");
  const [newText, setNewText] = useState("");
  const [newVisibility, setNewVisibility] = useState<"public" | "private" | "anonymous">("public");
  const [newSubRatings, setNewSubRatings] = useState({
    overall: 5,
    quality: 5,
    value: 5,
    communication: 5,
    hospitality: 5,
    networking: 5,
  });

  const modalSubRatingKeys = [
    { label: "Overall Rating", key: "overall" },
    { label: "Quality", key: "quality" },
    { label: "Value", key: "value" },
    { label: "Communication", key: "communication" },
    { label: "Hospitality", key: "hospitality" },
    { label: "Networking", key: "networking" },
  ] as const;

  const currentMonthYear = () => {
    const d = new Date();
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  const resetReviewForm = () => {
    setNewName("");
    setNewText("");
    setNewVisibility("public");
    setNewSubRatings({ overall: 5, quality: 5, value: 5, communication: 5, hospitality: 5, networking: 5 });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newText.trim() || !reviewModalSub || reviewSubmitting) return;
    setReviewError("");
    setReviewSubmitting(true);
    try {
      const res = await fetch("/api/v1/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: reviewModalSub.id, text: newText, ratings: newSubRatings, visibility: newVisibility }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setReviewError(json?.error?.message ?? "Couldn't submit your review. Please try again.");
        return;
      }
      setActionError("");
      setReviewModalSub(null);
      resetReviewForm();
    } catch {
      setReviewError("Couldn't reach the server to submit your review. Please try again.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  const isSelectedOrAwarded = (status: string) =>
    (QUALIFYING_SELECTION_STATUSES as readonly string[]).includes(status) ||
    (QUALIFYING_SELECTION_STATUSES as readonly string[]).map(normalizeSelectionStatusLabel).includes(status);

  // Colour of the organizer-note card, by status. The note's text itself only
  // ever comes from what the organizer wrote (s.statusNote) — never generated here.
  const getNoteTone = (status: string): "positive" | "negative" | "neutral" => {
    switch (status) {
      case "Selected":
      case "Award/Prize Winner":
      case "Finalist":
      case "Semi-Finalist":
      case "Quarter-Finalist":
      case "Nominee":
      case "Honorable Mention":
      case "Honourable Mention":
        return "positive";
      case "Not Selected":
      case "Disqualified":
        return "negative";
      default:
        return "neutral";
    }
  };

  // Only files the request — submission status doesn't change until admin
  // resolves it (see docs/refund-system-plan.md §5.2), so this just marks
  // the request as pending locally rather than flipping status.
  const handleWithdraw = async (id: string, reason: string): Promise<boolean> => {
    const res = await fetch(`/api/v1/submissions/${id}/withdraw`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reason.trim() || null }),
    }).catch(() => null);
    if (!res?.ok) return false;
    setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, withdrawalPending: true } : s)));
    return true;
  };

  // One-shot — the PATCH route 409s if a cover letter already exists (see
  // src/app/api/v1/submissions/[id]/cover-letter/route.ts), so this is only
  // ever reachable for a submission that skipped it at checkout.
  const handleAddCoverLetter = async (id: string, text: string) => {
    const res = await fetch(`/api/v1/submissions/${id}/cover-letter`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coverLetter: text }),
    }).catch(() => null);
    const json = await res?.json().catch(() => null);
    if (!res?.ok) return { ok: false as const, message: json?.error?.message };
    setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, coverLetter: json?.data?.coverLetter ?? text } : s)));
    return { ok: true as const };
  };

  const handleToggleArchive = async (id: string) => {
    const prevSubmissions = submissions;
    setActionError("");
    setSubmissions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isArchived: !s.isArchived } : s))
    );
    try {
      const res = await fetch(`/api/v1/submissions/${id}/archive`, { method: "PATCH" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setSubmissions(prevSubmissions);
        setActionError(json?.error?.message ?? "Couldn't update archive status. Please try again.");
      }
    } catch {
      setSubmissions(prevSubmissions);
      setActionError("Couldn't reach the server to update archive status. Please try again.");
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const allYears = [
    "All",
    ...Array.from(
      new Set(
        submissions
          .map((s) => (s.eventDate.match(/\d{4}/) || [])[0])
          .filter((y): y is string => !!y)
      )
    ).sort((a, b) => Number(b) - Number(a)),
  ];

  const filtered = submissions.filter((s) => {
    if (showArchived) {
      if (!s.isArchived) return false;
    } else {
      if (s.isArchived) return false;
    }
    const matchesStatus = filter === "All" || s.status === filter;
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      s.project.toLowerCase().includes(query) ||
      s.festival.toLowerCase().includes(query);
    const matchesYear =
      yearFilter === "All" || (s.eventDate.match(/\d{4}/) || [])[0] === yearFilter;
    return matchesStatus && matchesSearch && matchesYear;
  });

  const archivedCount = submissions.filter((s) => s.isArchived).length;
  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);

  const paginatedSubmissions = filtered.slice(startIndex, endIndex);

  // Shared expanded-detail body — rendered from both the desktop table row
  // and the mobile card list so the two layouts never drift out of sync.
  const renderSubmissionDetail = (s: CreatorSubmission) => (
    <div className="bg-slate-50/60 dark:bg-slate-900/30 p-5">
      {/* Header Box */}
      <div className="bg-white dark:bg-slate-950/50 rounded-xl border border-slate-200/60 dark:border-slate-800/60 shadow-xs mb-5 flex items-stretch overflow-hidden">
        {/* Square logo tile covering left side */}
        <div className={`w-16 shrink-0 bg-gradient-to-br ${s.posterColor} flex flex-col items-center justify-center relative overflow-hidden border-r border-slate-200/60 dark:border-slate-800/60`}>
          <div className="absolute inset-0 bg-black/25" />
          <svg className="relative z-10 w-6 h-6 text-white/90" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125M3.375 19.5h1.5C5.496 19.5 6 18.996 6 18.375m-3.75.125V4.875C2.25 3.839 3.089 3 4.125 3h15.75c1.036 0 1.875.84 1.875 1.875v13.5M6 18.375V6.75A.75.75 0 016.75 6h10.5a.75.75 0 01.75.75v11.625m0 0c0 .621.504 1.125 1.125 1.125h1.5" />
          </svg>
          <span className="relative z-10 text-[7px] font-black uppercase tracking-wider text-white/70 mt-0.5">Film</span>
        </div>
        {/* Festival info & tracking chip */}
        <div className="flex-1 flex items-center justify-between gap-4 p-4 min-w-0">
          <div className="flex-1 min-w-0">
            <h3 className="font-serif font-black text-slate-900 dark:text-white text-base leading-tight truncate">{s.festival}</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs font-medium mt-0.5 flex items-center gap-1.5">
              <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {s.location}
            </p>
          </div>
          {/* Tracking chip */}
          <div className="shrink-0 flex flex-col items-end gap-0.5">
            <span className="text-[9px] text-slate-400 uppercase tracking-widest font-bold">Tracking ID</span>
            <span className="font-mono font-black text-slate-800 dark:text-slate-100 text-lg leading-none">{s.trackingNumber}</span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

        {/* Left: Timeline + Contact + Actions */}
        <div className="lg:col-span-8 flex flex-col gap-4">

          {/* Date Timeline */}
          <div className="bg-white dark:bg-slate-950/50 rounded-xl border border-slate-200/60 dark:border-slate-800/60 p-3.5 shadow-xs">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-y-3 gap-x-0 relative">
              {/* Connector line */}
              <div className="absolute top-4 left-[calc(10%+2px)] right-[calc(10%+2px)] h-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

              {[
                {
                  label: "Submission Date", date: s.submitted, sub: "Application sent",
                  icon: (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  ),
                  color: "text-accent bg-primary/10 border-primary/25",
                },
                ...(s.deadlineLabel ? [{
                  label: s.deadlineLabel, date: s.deadlineDate, sub: "Submission cutoff",
                  icon: (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                    </svg>
                  ),
                  color: "text-[#e22635] bg-[#e22635]/10 border-[#e22635]/25",
                }] : []),
                {
                  label: "Notification Date", date: s.notificationDate, sub: "Decision expected",
                  icon: (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                    </svg>
                  ),
                  color: "text-amber-500 bg-amber-500/10 border-amber-500/25",
                },
                {
                  label: "Festival Date", date: s.eventDate, sub: "Festival run",
                  icon: (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  ),
                  color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/25",
                },
                {
                  label: "Result", date: s.status, sub: "Status updated",
                  icon: getStatusIcon(s.status, "w-3.5 h-3.5"),
                  color: `${getStatusColorClass(s.status)} ${getStatusBgClass(s.status, true)} border-current/25`,
                },
              ].map(({ label, date, sub, icon, color }, i) => (
                <div key={i} className="flex flex-col items-center text-center px-1">
                  <div className={`w-8 h-8 rounded-full border flex items-center justify-center mb-2 relative z-10 ${color}`}>
                    {icon}
                  </div>
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 block mb-0.5">{label}</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-tight">{date}</span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 hidden sm:block">{sub}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Contact row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={`mailto:${s.email}`}
              className="bg-white dark:bg-slate-950/50 rounded-xl border border-slate-200/60 dark:border-slate-800/60 overflow-hidden shadow-xs flex items-center gap-3 px-4 py-3 text-xs hover:bg-slate-50/80 dark:hover:bg-slate-800/20 transition-all hover:border-primary/30 group"
            >
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/15 transition-colors">
                <svg className="w-4 h-4 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Email</span>
                <span className="font-bold text-accent truncate block">{s.email}</span>
              </div>
            </a>
            <a
              href={s.website}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white dark:bg-slate-950/50 rounded-xl border border-slate-200/60 dark:border-slate-800/60 overflow-hidden shadow-xs flex items-center gap-3 px-4 py-3 text-xs hover:bg-slate-50/80 dark:hover:bg-slate-800/20 transition-all hover:border-primary/30 group"
            >
              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800/50 flex items-center justify-center shrink-0 group-hover:bg-slate-200/60 dark:group-hover:bg-slate-700/50 transition-colors">
                <svg className="w-4 h-4 text-slate-500 dark:text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Website</span>
                <span className="font-bold text-accent truncate block">{s.website.replace(/^https?:\/\/(www\.)?/, "")}</span>
              </div>
            </a>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap sm:justify-end gap-2.5">
            {isSelectedOrAwarded(s.status) && (
              <button
                onClick={() => {
                  setReviewModalSub(s);
                  resetReviewForm();
                }}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-black text-amber-600 dark:text-amber-400 border border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/20 hover:border-amber-400/50 transition-all flex items-center justify-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118L2.05 9.601c-.783-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
                Add a Review
              </button>
            )}
            <button
              onClick={() => setCoverLetterModalSub(s)}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-black text-accent border border-primary/25 bg-primary/5 hover:bg-primary/10 hover:border-primary/40 transition-all flex items-center justify-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                {s.coverLetter ? (
                  <>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </>
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                )}
              </svg>
              {s.coverLetter ? "View Cover Letter" : "Add Cover Letter"}
            </button>
            {s.submissionFormAnswers && s.submissionFormAnswers.length > 0 && (
              <button
                onClick={() => setSubmissionFormModalSub(s)}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-black text-accent border border-primary/25 bg-primary/5 hover:bg-primary/10 hover:border-primary/40 transition-all flex items-center justify-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                View Submission Form
              </button>
            )}
            <button
              onClick={() => handleToggleArchive(s.id)}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-black text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
              </svg>
              {s.isArchived ? "Unarchive" : "Archive"}
            </button>
            {s.status !== "Withdrawn" && s.withdrawalPending && (
              <span className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-black text-amber-500 border border-amber-500/30 bg-amber-500/5 flex items-center justify-center gap-1.5">
                Withdrawal Pending Review
              </span>
            )}
            {s.status !== "Withdrawn" && !s.withdrawalPending && !s.withdrawalClosed && (
              <button
                onClick={() => {
                  setWithdrawModalSub(s);
                  setWithdrawReason("");
                  setWithdrawStep("confirm");
                }}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-black text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/30 bg-white dark:bg-slate-900 hover:bg-red-500/5 hover:border-red-300 transition-all flex items-center justify-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Withdraw
              </button>
            )}
          </div>
        </div>

        {/* Right: Receipt Card */}
        <div className="lg:col-span-4 relative">
          {/* Ticket-stub notches */}
          <div className="absolute -left-2.5 top-[45%] w-5 h-5 rounded-full bg-slate-50 dark:bg-[#0b0e13] border border-slate-200/60 dark:border-slate-800/60 hidden lg:block z-10" />
          <div className="absolute -right-2.5 top-[45%] w-5 h-5 rounded-full bg-slate-50 dark:bg-[#0b0e13] border border-slate-200/60 dark:border-slate-800/60 hidden lg:block z-10" />

          <div className="bg-white dark:bg-slate-950/50 rounded-xl border border-slate-200/60 dark:border-slate-800/60 shadow-xs h-full flex flex-col overflow-hidden">
            {/* Receipt header */}
            <div className="px-5 pt-5 pb-4 border-b border-dashed border-slate-200 dark:border-slate-800/80">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800/50 flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Category</span>
                </div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest pr-3">Amount</span>
              </div>
            </div>

            {/* Receipt body */}
            <div className="px-5 py-4 flex-1 space-y-4">
              {(() => {
                // categoryFees holds the real per-category amounts recorded at
                // submission time; fall back to a single combined row for any
                // older data that predates that field being populated.
                const lineItems = s.categoryFees.length > 0
                  ? s.categoryFees
                  : s.category.split(",").map((name) => ({ name: name.trim(), amount: s.totalPaid }));
                const categoriesCount = lineItems.length;
                const sym = s.currencySymbol ?? "$";
                const totalFeeFormatted = sym + s.totalPaid.toFixed(2);

                return (
                  <>
                    <div>
                      <div className="flex flex-col gap-1.5">
                        {lineItems.map((item, idx) => (
                          <div key={idx} className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/50 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 leading-snug flex justify-between items-center gap-2">
                            <span className="truncate">{item.name}</span>
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">{sym}{item.amount.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-1 border-t border-dashed border-slate-200 dark:border-slate-800/80">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Entry Fee {categoriesCount > 1 && `(x${categoriesCount})`}</span>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{totalFeeFormatted}</span>
                      </div>
                      <div className="flex justify-between items-center pt-1.5 border-t border-slate-100 dark:border-slate-800/60">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Total Paid</span>
                        <span className="text-lg font-extrabold text-accent leading-none">{totalFeeFormatted}</span>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Receipt footer */}
            <div className="px-5 pt-3 pb-5 border-t border-dashed border-slate-200 dark:border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Verified Payment</span>
                <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                  Success
                </span>
              </div>
              <button
                onClick={() => {
                  const lineItems = s.categoryFees.length > 0
                    ? s.categoryFees.map((c) => ({ label: c.name, amount: c.amount, note: c.note }))
                    : s.category.split(",").map((name) => ({ label: name.trim(), amount: s.totalPaid }));
                  downloadInvoicePdf({
                    invoiceNumber: s.trackingNumber,
                    issuedDate: s.submitted,
                    billedTo: { name: user?.name ?? "Creator", email: user?.email },
                    billedFrom: { name: s.festival, email: s.email || undefined, address: s.location || undefined },
                    projectTitle: s.project,
                    lineItems,
                    total: s.totalPaid,
                    currencySymbol: s.currencySymbol ?? "$",
                  });
                }}
                className="w-full py-2.5 px-4 bg-primary hover:bg-[#015fa8] text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-md shadow-primary/20"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                Download Invoice
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Organizer Feedback / Reason — fills the free space below */}
      {(() => {
        const noteText = s.statusNote.trim();
        if (!noteText) return null;
        const fb = { tone: getNoteTone(s.status), label: "Note", text: noteText };
        const tones = {
          positive: { wrap: "border-emerald-500/20 bg-emerald-500/5", icon: "text-emerald-500 bg-emerald-500/10", title: "text-emerald-700 dark:text-emerald-400" },
          negative: { wrap: "border-red-500/20 bg-red-500/5", icon: "text-red-500 bg-red-500/10", title: "text-red-700 dark:text-red-400" },
          neutral: { wrap: "border-slate-200/60 dark:border-slate-800/60 bg-slate-50/60 dark:bg-slate-900/30", icon: "text-slate-500 bg-slate-500/10", title: "text-slate-700 dark:text-slate-300" },
        }[fb.tone];
        return (
          <div className={`mt-5 rounded-xl border p-4 ${tones.wrap}`}>
            <div className="flex items-start gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tones.icon}`}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4-.8L3 20l1.3-3.9A7.96 7.96 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-[11px] font-black uppercase tracking-wider mb-1 ${tones.title}`}>{fb.label}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{fb.text}</p>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">My Submissions</h2>
            <p className="text-sm text-slate-400 mt-0.5">Track, filter and manage all your festival submissions</p>
          </div>
          <div className="submission-actions flex flex-wrap items-center gap-2">
            {/* <button
              onClick={() => onNavigate?.("submit-festival")}
              className="text-xs px-3 py-2 flex items-center gap-1.5 rounded-lg btn-red font-bold"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Submit to Festival
            </button> */}
            <button
              onClick={() => {
                setShowArchived(!showArchived);
                setCurrentPage(1);
              }}
              className={`text-xs px-3 py-2 flex items-center gap-1.5 rounded-lg border transition-all ${showArchived
                ? "bg-amber-500/10 text-amber-500 border-amber-500/30 font-bold hover:bg-amber-500/20"
                : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 font-bold"
                }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                {showArchived ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15M9 12l3-3m0 0l3 3m-3-3V15" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-19.5 0A2.25 2.25 0 004.5 15h15a2.25 2.25 0 002.25-2.25m-19.5 0v.25A2.25 2.25 0 004.5 15.25h15a2.25 2.25 0 002.25-2.25v-.25M9 3h6m-3 0v3M3.75 6h16.5" />
                )}
              </svg>
              {showArchived ? "Show Active" : "Archived"}
              {archivedCount > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${showArchived ? "bg-amber-500 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  }`}>
                  {archivedCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setIsExportModalOpen(true)}
              className="btn-ghost text-xs px-3 py-2 flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
              </svg>
              Download Submissions
            </button>
          </div>
        </div>

        {loadError && (
          <div role="alert" className="mb-4 flex items-center justify-between gap-3 text-xs text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-lg px-4 py-3">
            <span className="font-semibold">{loadError}</span>
            <button type="button" onClick={loadSubmissions} className="btn-ghost text-xs px-3 py-1 shrink-0">Retry</button>
          </div>
        )}
        {actionError && (
          <div role="alert" className="mb-4 flex items-center justify-between gap-3 text-xs text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-lg px-4 py-3">
            <span>{actionError}</span>
            <button type="button" onClick={() => setActionError("")} className="font-bold hover:underline shrink-0">Dismiss</button>
          </div>
        )}

        {/* Controls Bar: Search & Status Dropdown */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6 relative">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              placeholder="Search by project or festival name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50/50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 rounded-lg pl-9 pr-8 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all"
            />
            <svg className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Filter Dropdowns: Year + Status */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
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
              className="w-full sm:w-56 text-left text-xs font-bold px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 flex items-center justify-between gap-2.5 hover:border-primary/40 transition-colors"
            >
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-medium">Status:</span>
                {getStatusIcon(filter, `w-3.5 h-3.5 shrink-0 ${getStatusColorClass(filter)}`)}
                <span className={`font-black whitespace-nowrap ${getStatusColorClass(filter)}`}>{filter}</span>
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
                <div className="absolute right-0 mt-1.5 w-full sm:w-56 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 shadow-lg p-1 z-40 max-h-64 overflow-y-auto">
                  {allStatuses.map((f) => (
                    <button
                      key={f}
                      onClick={() => {
                        setFilter(f);
                        setIsStatusDropdownOpen(false);
                      }}
                      className={`w-full text-left text-xs px-3.5 py-2 rounded-md font-semibold transition-colors flex items-center gap-2 ${filter === f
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

        {/* Mobile cards */}
        <div className="sm:hidden -mx-6 border-t border-slate-100 dark:border-slate-800">
          {paginatedSubmissions.map((s) => {
            const isExpanded = expandedId === s.id;

            let submissionStatus = "In Consideration";
            let judgingStatus = s.status;
            if (s.status === "Withdrawn") {
              submissionStatus = "Withdrawn";
              judgingStatus = "Withdrawn";
            } else if (s.status === "Disqualified") {
              submissionStatus = "Disqualified";
              judgingStatus = "Disqualified";
            }

            return (
              <div key={s.id} className="border-b border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => toggleExpand(s.id)}
                  className={`w-full text-left px-4 py-4 transition-colors ${isExpanded ? "bg-slate-100/50 dark:bg-slate-800/30" : "hover:bg-slate-50/60 dark:hover:bg-slate-800/20"}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-800 dark:text-white truncate">{s.festival}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{s.project}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => { e.stopPropagation(); handleToggleArchive(s.id); }}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); handleToggleArchive(s.id); } }}
                        className="p-1 rounded-md transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500"
                        title={s.isArchived ? "Unarchive Submission" : "Archive Submission"}
                      >
                        {s.isArchived ? (
                          <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15M9 12l3-3m0 0l3 3m-3-3V15" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-19.5 0A2.25 2.25 0 004.5 15h15a2.25 2.25 0 002.25-2.25m-19.5 0v.25A2.25 2.25 0 004.5 15.25h15a2.25 2.25 0 002.25-2.25v-.25M9 3h6m-3 0v3M3.75 6h16.5" />
                          </svg>
                        )}
                      </span>
                      <svg className={`w-4 h-4 text-slate-400 transition-transform ${isExpanded ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                      </svg>
                    </div>
                  </div>
                  <div className="flex items-center flex-wrap gap-1.5 mt-2.5">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${getStatusBgClass(submissionStatus, true)} ${getStatusColorClass(submissionStatus)}`}>
                      {getStatusIcon(submissionStatus, "w-3 h-3 shrink-0")}
                      {submissionStatus}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${getStatusBgClass(judgingStatus, true)} ${getStatusColorClass(judgingStatus)}`}>
                      {getStatusIcon(judgingStatus, "w-3 h-3 shrink-0")}
                      {judgingStatus}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">
                    Notification: <span className="font-semibold text-slate-600 dark:text-slate-300">{s.notificationDate}</span>
                  </p>
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      {renderSubmissionDetail(s)}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}

          {loadingSubmissions && (
            <div className="p-4 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-20 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
              ))}
            </div>
          )}
          {!loadingSubmissions && paginatedSubmissions.length === 0 && (
            <div className="py-12 text-center text-slate-400 dark:text-slate-500 px-4">
              <svg className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
              </svg>
              <p className="text-sm font-semibold">No submissions found</p>
              <p className="text-xs mt-1">Try resetting your status filter or search query.</p>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800">
                <th className="pb-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[35%]">Festival</th>
                <th className="pb-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[20%]">Project</th>
                <th className="pb-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[15%]">Notification Date</th>
                <th className="pb-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[15%]">Submission Status</th>
                <th className="pb-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[15%]">Selection Status</th>
                <th className="pb-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right w-[5%]"></th>
              </tr>
            </thead>
            <tbody>
              {paginatedSubmissions.map((s) => {
                const isExpanded = expandedId === s.id;

                // Submission Status only ever reflects whether the submission itself is
                // still in consideration, disqualified, or withdrawn. Every other outcome
                // (Under Review, Selected, Not Selected, Finalist, etc.) is a Selection Status.
                let submissionStatus = "In Consideration";
                let judgingStatus = s.status;

                if (s.status === "Withdrawn") {
                  submissionStatus = "Withdrawn";
                  judgingStatus = "Withdrawn";
                } else if (s.status === "Disqualified") {
                  submissionStatus = "Disqualified";
                  judgingStatus = "Disqualified";
                } else {
                  submissionStatus = "In Consideration";
                  judgingStatus = s.status;
                }

                return (
                  <Fragment key={s.id}>
                    {/* Main Row */}
                    <tr
                      onClick={() => toggleExpand(s.id)}
                      className={`cursor-pointer transition-all border-b border-slate-100 dark:border-slate-800/40 ${isExpanded
                        ? "bg-slate-100/50 dark:bg-slate-800/30 text-slate-900 dark:text-white"
                        : "hover:bg-slate-50/60 dark:hover:bg-slate-800/20 text-slate-800 dark:text-slate-200"
                        }`}
                    >
                      <td className="py-4 px-4 font-bold whitespace-nowrap max-w-[280px] truncate">{s.festival}</td>
                      <td className="py-4 px-4 font-bold whitespace-nowrap">{s.project}</td>
                      <td className="py-4 px-4 whitespace-nowrap text-xs font-semibold text-slate-500 dark:text-slate-400">{s.notificationDate}</td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${getStatusBgClass(submissionStatus, true)} ${getStatusColorClass(submissionStatus)}`}
                        >
                          {getStatusIcon(submissionStatus, "w-3.5 h-3.5 shrink-0")}
                          {submissionStatus}
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${getStatusBgClass(judgingStatus, true)} ${getStatusColorClass(judgingStatus)}`}
                        >
                          {getStatusIcon(judgingStatus, "w-3.5 h-3.5 shrink-0")}
                          {judgingStatus}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-3" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => toggleExpand(s.id)}
                            className="p-1 rounded-md transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            {isExpanded ? (
                              <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                              </svg>
                            ) : (
                              <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                              </svg>
                            )}
                          </button>
                          <button
                            onClick={() => handleToggleArchive(s.id)}
                            className="p-1 rounded-md transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                            title={s.isArchived ? "Unarchive Submission" : "Archive Submission"}
                          >
                            {s.isArchived ? (
                              <svg className="w-4 h-4 text-amber-500 hover:text-amber-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15M9 12l3-3m0 0l3 3m-3-3V15" />
                              </svg>
                            ) : (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-19.5 0A2.25 2.25 0 004.5 15h15a2.25 2.25 0 002.25-2.25m-19.5 0v.25A2.25 2.25 0 004.5 15.25h15a2.25 2.25 0 002.25-2.25v-.25M9 3h6m-3 0v3M3.75 6h16.5" />
                              </svg>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Dropdown Row */}
                    {isExpanded && (
                      <tr className="border-b border-slate-100 dark:border-slate-800">
                        <td colSpan={6} className="p-0">
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: "easeOut" }}
                            className="overflow-hidden"
                          >
                            {/* Body */}
                            {renderSubmissionDetail(s)}
                          </motion.div>
                        </td>
                      </tr>
                    )
                    }
                  </Fragment>
                );
              })}
              {loadingSubmissions && (
                <>
                  <SkeletonTableRow cols={6} />
                  <SkeletonTableRow cols={6} />
                  <SkeletonTableRow cols={6} />
                  <SkeletonTableRow cols={6} />
                  <SkeletonTableRow cols={6} />
                </>
              )}
              {!loadingSubmissions && paginatedSubmissions.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 dark:text-slate-500">
                    <svg className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
                    </svg>
                    <p className="text-sm font-semibold">No submissions found</p>
                    <p className="text-xs mt-1">Try resetting your status filter or search query.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalItems > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
              {/* Show items label */}
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing <span className="font-bold text-slate-800 dark:text-slate-200">{startIndex + 1}</span> to{" "}
                <span className="font-bold text-slate-800 dark:text-slate-200">{endIndex}</span> of{" "}
                <span className="font-bold text-slate-800 dark:text-slate-200">{totalItems}</span> submissions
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
                      {[5, 10, 25, 50, 100].map((limit) => (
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

      {/* Export Modal Overlay */}
      <AnimatePresence>
        {isExportModalOpen && (
          <>
            {/* Backdrop */}
            <div
              onClick={() => setIsExportModalOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[100] flex items-center justify-center p-4"
            >
              {/* Modal Box */}
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 15 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 15 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-6 relative overflow-visible"
              >
                {/* Close Button */}
                <button
                  onClick={() => setIsExportModalOpen(false)}
                  className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>

                {/* Title */}
                <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
                  <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                  </svg>
                  Download Submissions
                </h3>

                {/* Form fields */}
                <div className="space-y-5">
                  {/* Date Range Selection */}
                  <div className="relative">
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                      Date Range
                    </label>
                    <button
                      onClick={() => setIsDateRangeDropdownOpen(!isDateRangeDropdownOpen)}
                      className="w-full text-left text-xs font-bold px-3.5 py-3 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 text-slate-800 dark:text-slate-200 flex items-center justify-between gap-2.5 hover:border-primary/40 transition-colors"
                    >
                      <span>{exportDateRange}</span>
                      <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isDateRangeDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {isDateRangeDropdownOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-40"
                          onClick={() => setIsDateRangeDropdownOpen(false)}
                        />
                        <div className="absolute left-0 w-full mt-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg p-1 z-50">
                          {["Last 7 days", "Last 30 days", "Last 3 months", "Last 12 months", "All Time", "Custom Range"].map((range) => (
                            <button
                              key={range}
                              onClick={() => {
                                setExportDateRange(range);
                                setIsDateRangeDropdownOpen(false);
                              }}
                              className={`w-full text-left text-xs px-3.5 py-2.5 rounded-md font-semibold transition-colors ${exportDateRange === range
                                ? "bg-primary/10 text-accent font-bold"
                                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"
                                }`}
                            >
                              {range}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Custom Date Range Inputs */}
                  {exportDateRange === "Custom Range" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                          From
                        </label>
                        <input
                          type="date"
                          value={customDateFrom}
                          onChange={(e) => setCustomDateFrom(e.target.value)}
                          className="w-full text-xs font-bold px-3.5 py-3 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-primary/40"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                          To
                        </label>
                        <input
                          type="date"
                          value={customDateTo}
                          onChange={(e) => setCustomDateTo(e.target.value)}
                          className="w-full text-xs font-bold px-3.5 py-3 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-primary/40"
                        />
                      </div>
                    </div>
                  )}

                  {/* Export Type (Radio buttons) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                      Export Type
                    </label>
                    <div className="space-y-3">
                      {["CSV", "Excel", "PDF"].map((type) => {
                        const isSelected = exportType === type;
                        return (
                          <label
                            key={type}
                            className="flex items-center gap-3 cursor-pointer group"
                          >
                            <input
                              type="radio"
                              name="exportType"
                              value={type}
                              checked={isSelected}
                              onChange={() => setExportType(type)}
                              className="sr-only"
                            />
                            {/* Custom radio button */}
                            <span className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${isSelected
                              ? "border-primary"
                              : "border-slate-300 dark:border-slate-700 group-hover:border-slate-400 dark:group-hover:border-slate-600"
                              }`}>
                              {isSelected && (
                                <span className="w-2 h-2 rounded-full bg-primary" />
                              )}
                            </span>
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                              {type}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Footer Action Button */}
                {exportError && (
                  <p role="alert" className="mt-4 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-lg px-3 py-2">
                    {exportError}
                  </p>
                )}
                <div className="mt-8 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-900 pt-4">
                  <button
                    onClick={() => { setExportError(""); setIsExportModalOpen(false); }}
                    className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:border-[#e22635]/40 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      const now = Date.now();
                      const dayMs = 86400000;
                      let fromMs = -Infinity;
                      let toMs = Infinity;
                      if (exportDateRange === "Last 7 days") fromMs = now - 7 * dayMs;
                      else if (exportDateRange === "Last 30 days") fromMs = now - 30 * dayMs;
                      else if (exportDateRange === "Last 3 months") fromMs = now - 90 * dayMs;
                      else if (exportDateRange === "Last 12 months") fromMs = now - 365 * dayMs;
                      else if (exportDateRange === "Custom Range") {
                        if (customDateFrom) fromMs = new Date(`${customDateFrom}T00:00:00`).getTime();
                        if (customDateTo) toMs = new Date(`${customDateTo}T23:59:59`).getTime();
                      }
                      const matching = submissions.filter((s) => {
                        if (exportDateRange === "All Time") return true;
                        const ts = Date.parse(s.submitted);
                        if (Number.isNaN(ts)) return false;
                        return ts >= fromMs && ts <= toMs;
                      });
                      if (matching.length === 0) {
                        setExportError("No submissions found in the selected date range.");
                        return;
                      }
                      setExportError("");
                      const headers = ["Tracking #", "Submitted", "Festival", "Project", "Category", "Status", "Fee", "Notification Date"];
                      const rows = matching.map((s) => [
                        s.trackingNumber,
                        s.submitted,
                        s.festival,
                        s.project,
                        s.category,
                        s.status,
                        `${s.currencySymbol ?? "$"}${s.totalPaid.toFixed(2)}`,
                        s.notificationDate,
                      ]);
                      const filename = `submissions_${new Date().toISOString().slice(0, 10)}`;
                      if (exportType === "CSV") exportCsv(headers, rows, filename);
                      else if (exportType === "Excel") exportXls(headers, rows, filename);
                      else exportPdf("My Submissions", headers, rows, filename);
                      setIsExportModalOpen(false);
                    }}
                    className="px-5 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-primary/15 flex items-center gap-1.5"
                  >
                    Download Submission
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* Write a Review Modal */}
      {reviewModalSub && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Review {reviewModalSub.festival}
              </h3>
              <button
                onClick={() => setReviewModalSub(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-medium p-1 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleReviewSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Jane Doe"
                    className="w-full text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                    Review Date
                  </label>
                  <input
                    type="text"
                    disabled
                    value={currentMonthYear()}
                    className="w-full text-sm bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2 text-slate-400 dark:text-slate-500 focus:outline-none cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Sub-ratings Interactive Stars */}
              <div className="border-t border-b border-slate-100 dark:border-slate-800/60 py-4 my-2">
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-3.5 uppercase tracking-wider">
                  Rate the Festival
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
                  {modalSubRatingKeys.map(({ label, key }) => (
                    <div key={key} className="flex items-center justify-between gap-4">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300 shrink-0">
                        {label}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, starIdx) => {
                          const starVal = starIdx + 1;
                          const currentVal = newSubRatings[key];
                          return (
                            <button
                              type="button"
                              key={starIdx}
                              onClick={() => setNewSubRatings((prev) => ({ ...prev, [key]: starVal }))}
                              className="text-slate-300 dark:text-slate-700 hover:scale-110 transition-transform focus:outline-none p-0.5"
                            >
                              <svg
                                className={`w-5 h-5 ${starVal <= currentVal ? "text-orange-500" : "text-slate-200 dark:text-slate-850"
                                  }`}
                                fill="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                              </svg>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                  Review Text
                </label>
                <textarea
                  required
                  rows={4}
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="Share your experience at this festival (networking, organization, quality of events, etc.)..."
                  className="w-full text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
                />
              </div>

              {/* Visibility */}
              <div className="border border-slate-100 dark:border-slate-800/60 rounded-lg p-4">
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-wider">
                  Who should see this review and ratings?
                </h4>
                <div className="space-y-2.5">
                  {([
                    { value: "public", label: "Public", desc: "Display review on festival's profile next to my name." },
                    { value: "private", label: "Private", desc: "Only the festival can see my review." },
                    { value: "anonymous", label: "Anonymous", desc: "The festival can see my review but I will remain anonymous." },
                  ] as const).map(({ value, label, desc }) => (
                    <label
                      key={value}
                      className="flex items-start gap-2.5 cursor-pointer group"
                    >
                      <div className="relative mt-0.5 shrink-0">
                        <input
                          type="radio"
                          name="visibility"
                          value={value}
                          checked={newVisibility === value}
                          onChange={() => setNewVisibility(value)}
                          className="sr-only"
                        />
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${newVisibility === value
                          ? "border-blue-600 dark:border-blue-500"
                          : "border-slate-300 dark:border-slate-600 group-hover:border-blue-400 dark:group-hover:border-blue-600"
                          }`}>
                          {newVisibility === value && (
                            <div className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-500" />
                          )}
                        </div>
                      </div>
                      <div className="text-sm leading-snug">
                        <span className={`font-semibold ${newVisibility === value ? "text-blue-600 dark:text-blue-400" : "text-slate-700 dark:text-slate-300"}`}>
                          {label}.
                        </span>{" "}
                        <span className="text-slate-500 dark:text-slate-400">{desc}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Form buttons */}
              {reviewError && (
                <p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-lg px-3 py-2">
                  {reviewError}
                </p>
              )}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 shrink-0">
                <button
                  type="button"
                  disabled={reviewSubmitting}
                  onClick={() => { setReviewError(""); setReviewModalSub(null); }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-2 bg-white dark:bg-slate-900 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors rounded-lg px-5 py-2 shadow-sm disabled:opacity-50"
                >
                  {reviewSubmitting ? "Submitting…" : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {withdrawModalSub && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg max-w-md w-full shadow-2xl flex flex-col">
            {withdrawStep === "confirm" ? (
              <>
                <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between shrink-0">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Withdraw Submission
                  </h3>
                  <button
                    onClick={() => setWithdrawModalSub(null)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-medium p-1 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="p-6 space-y-4">
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Are you sure you want to request withdrawal from <span className="font-bold text-slate-900 dark:text-white">{withdrawModalSub.festival}</span>? This sends a request to admin for review — your submission stays exactly as it is until that&rsquo;s resolved.
                  </p>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                      Reason <span className="font-normal normal-case text-slate-400">(optional)</span>
                    </label>
                    <textarea
                      rows={3}
                      value={withdrawReason}
                      onChange={(e) => setWithdrawReason(e.target.value)}
                      placeholder="Let us know why you're withdrawing (optional)..."
                      className="w-full text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/20 resize-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 p-5 pt-0">
                  <button
                    type="button"
                    onClick={() => setWithdrawModalSub(null)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-2 bg-white dark:bg-slate-900 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await handleWithdraw(withdrawModalSub.id, withdrawReason);
                      if (ok) setWithdrawStep("done");
                      else setWithdrawModalSub(null);
                    }}
                    className="text-xs font-bold text-white bg-red-600 hover:bg-red-700 transition-colors rounded-lg px-5 py-2 shadow-sm"
                  >
                    Withdraw Submission
                  </button>
                </div>
              </>
            ) : (
              <div className="p-6 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
                  <svg className="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-sm font-black text-slate-900 dark:text-white">Withdrawal Requested</p>
                <p className="text-xs text-slate-500 dark:text-slate-300 max-w-sm mx-auto">
                  Your request to withdraw from <span className="font-bold text-slate-700 dark:text-slate-100">{withdrawModalSub.festival}</span> is now pending admin review — nothing changes until then.
                  {withdrawModalSub.totalPaid > 0 && (
                    <> If approved, your entry fee of <span className="font-bold text-slate-700 dark:text-slate-100">{withdrawModalSub.fee}</span> (or a portion of it, depending on Submission Protection) will be refunded within <span className="font-bold text-slate-700 dark:text-slate-100">5–7 working days</span>.</>
                  )}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setWithdrawModalSub(null)}
                    className="text-xs font-bold text-white bg-red-600 hover:bg-red-700 transition-colors rounded-lg px-6 py-2.5 shadow-sm"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {coverLetterModalSub && (
        <CoverLetterModal
          title={`${coverLetterModalSub.project} — ${coverLetterModalSub.festival}`}
          coverLetter={coverLetterModalSub.coverLetter}
          onClose={() => setCoverLetterModalSub(null)}
          onSave={coverLetterModalSub.coverLetter ? undefined : (text) => handleAddCoverLetter(coverLetterModalSub.id, text)}
        />
      )}

      {submissionFormModalSub && submissionFormModalSub.submissionFormAnswers && (
        <SubmissionFormAnswersModal
          title={`${submissionFormModalSub.project} — ${submissionFormModalSub.festival}`}
          answers={submissionFormModalSub.submissionFormAnswers}
          onClose={() => setSubmissionFormModalSub(null)}
        />
      )}
    </div >
  );
}

export default SubmissionsPanel;
