"use client";

import { useState, useEffect, useRef, Fragment } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import type { OrgNavSection } from "./types";
import { SkeletonTableRow } from "./Skeleton";
import { matchesDateFilter, DEFAULT_DATE_FILTER, type DateFilterValue } from "./orgTransactionsShared";
import { formatMoney } from "@/lib/currency";
import VideoEmbedModal from "./VideoEmbedModal";
import AwardPrizeModal from "./AwardPrizeModal";
import CoverLetterModal from "@/components/CoverLetterModal";
import StudentIdModal from "@/components/submissions/StudentIdModal";
import SubmissionFormAnswersModal from "@/components/submissions/SubmissionFormAnswersModal";
import type { SubmissionFormAnswerSnapshot } from "@/lib/submission-form-config";
import { SELECTION_STATUSES, WINNER_SELECTION_STATUSES, SUBMISSION_STATUSES } from "@/lib/submission-statuses";

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Fired whenever a submission's selection status or archive state changes,
// so the sidebar's "Under Review" badge (a live count, not an unread
// counter) can refresh without polling.
export const SUBMISSIONS_UPDATED_EVENT = "submissionsUpdated";

function toISODate(display: string) {
  const d = new Date(display);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().split("T")[0];
}

function isoToDisplay(iso: string) {
  if (!iso) return "";
  const [y, m, day] = iso.split("-");
  return `${day}-${m}-${y}`;
}

function displayToISO(display: string) {
  const match = display.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return "";
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/* 6-month "seasons" (Jan–Jun / Jul–Dec), newest first: upcoming seasons, then the current (active) one, then previous ones. */
const SEASONS_UPCOMING = 2;
const SEASONS_PREVIOUS = 8;
function seasonBuckets(): { label: string; from: string; to: string; active: boolean }[] {
  const now = new Date();
  const base = now.getFullYear() * 2 + (now.getMonth() < 6 ? 0 : 1);
  const buckets: { label: string; from: string; to: string; active: boolean }[] = [];

  for (let offset = SEASONS_UPCOMING; offset >= -SEASONS_PREVIOUS; offset--) {
    const idx = base + offset;
    const year = Math.floor(idx / 2);
    const startMonth = idx - year * 2 === 0 ? 0 : 6;
    const endMonth = startMonth + 5;
    const from = `${year}-${String(startMonth + 1).padStart(2, "0")}-01`;
    const lastDay = new Date(year, endMonth + 1, 0).getDate();
    const to = `${year}-${String(endMonth + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    const label = `${MONTH_NAMES[startMonth].slice(0, 3)} ${year} to ${MONTH_NAMES[endMonth].slice(0, 3)} ${year}`;
    buckets.push({ label, from, to, active: offset === 0 });
  }
  return buckets;
}

function seasonFilterLabel(filter: DateFilterValue, buckets: { label: string; from: string; to: string }[]): string {
  if (filter.mode === "month") {
    if (filter.year && filter.month) return `${MONTH_NAMES[Number(filter.month) - 1]} ${filter.year}`;
    return "Select Month";
  }
  if (filter.mode === "custom") {
    if (filter.from && filter.to) {
      const match = buckets.find(b => b.from === filter.from && b.to === filter.to);
      if (match) return match.label;
      return `${isoToDisplay(filter.from)} → ${isoToDisplay(filter.to)}`;
    }
    return "Custom Range";
  }
  return "All Time";
}

/* ── Same style/behavior as the Transactions "All Time" filter, "Year" renamed to "Season" (now rolling 6-month buckets) ── */
function SeasonFilter({ value, onChange, availableYears }: { value: DateFilterValue; onChange: (v: DateFilterValue) => void; availableYears: string[] }) {
  const [open, setOpen] = useState(false);
  const [uiTab, setUiTab] = useState<"all" | "season" | "month" | "custom">(value.mode === "all" ? "all" : value.mode === "month" ? "month" : "season");
  const buckets = seasonBuckets();
  const activeBucket = buckets.find(b => b.active)!;
  const selectedBucket = value.mode === "custom" ? buckets.find(b => b.from === value.from && b.to === value.to) : undefined;

  const MODES: { key: "all" | "season" | "month" | "custom"; label: string }[] = [
    { key: "all", label: "All Time" },
    { key: "season", label: "Season" },
    { key: "month", label: "Month" },
    { key: "custom", label: "Custom" },
  ];

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1.5 pl-3 pr-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all ${open ? "border-primary bg-primary/5 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
        {seasonFilterLabel(value, buckets)}
        <svg className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1.5 w-72 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg p-3 z-40">
            <div className="flex gap-1 mb-3">
              {MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => { setUiTab(m.key); if (m.key === "all") onChange({ mode: "all" }); else if (m.key === "season" && !selectedBucket) onChange({ mode: "custom", from: activeBucket.from, to: activeBucket.to }); }}
                  className={`flex-1 text-[11px] font-bold px-2 py-1.5 rounded-md transition-colors ${uiTab === m.key ? "bg-primary text-white" : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50"}`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {uiTab === "season" && (
              <div className="flex flex-col gap-1.5 max-h-64 overflow-y-auto no-scrollbar">
                {buckets.map((b) => {
                  const isSelected = selectedBucket ? selectedBucket.from === b.from && selectedBucket.to === b.to : false;
                  return (
                    <button
                      key={b.from}
                      ref={b.active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                      type="button"
                      onClick={() => onChange({ mode: "custom", from: b.from, to: b.to })}
                      className={`text-left text-xs font-bold px-3 py-2 rounded-lg border transition-colors ${isSelected ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>
            )}

            {uiTab === "month" && (
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={value.month ?? ""}
                  onChange={(e) => onChange({ mode: "month", year: value.year ?? availableYears[0], month: e.target.value })}
                  className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary"
                >
                  <option value="" disabled>Month</option>
                  {MONTH_NAMES.map((name, i) => (
                    <option key={name} value={String(i + 1).padStart(2, "0")}>{name}</option>
                  ))}
                </select>
                <select
                  value={value.year ?? ""}
                  onChange={(e) => onChange({ mode: "month", year: e.target.value, month: value.month })}
                  className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary"
                >
                  <option value="" disabled>Year</option>
                  {availableYears.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            )}

            {uiTab === "custom" && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block mb-1">From</label>
                  <input
                    type="text"
                    value={isoToDisplay(value.from ?? "")}
                    onChange={(e) => {
                      const iso = displayToISO(e.target.value);
                      if (iso) onChange({ mode: "custom", from: iso, to: value.to });
                    }}
                    placeholder="DD-MM-YYYY"
                    maxLength={10}
                    className="w-full px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-primary tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block mb-1">To</label>
                  <input
                    type="text"
                    value={isoToDisplay(value.to ?? "")}
                    onChange={(e) => {
                      const iso = displayToISO(e.target.value);
                      if (iso) onChange({ mode: "custom", from: value.from, to: iso });
                    }}
                    placeholder="DD-MM-YYYY"
                    maxLength={10}
                    className="w-full px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-primary tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const ALL_FILTER = ["All", "In Consideration", "Disqualified", "Withdrawn", "Under Review", "Selected", "Not Selected", "Award/Prize Winner", "Nominee", "Finalist", "Semi-Finalist", "Quarter-Finalist", "Group Stage", "Honourable Mention", "Undecided"];

/* ── Color helpers (creator-style) ──────────────────── */
const getStatusColorClass = (status: string) => {
  switch (status) {
    case "All": return "text-accent";
    case "In Consideration": return "text-emerald-600";
    case "Under Review": return "text-blue-600";
    case "Selected": return "text-teal-600";
    case "Not Selected": return "text-red-600";
    case "Award/Prize Winner":
    case "Winner": return "text-amber-600";
    case "Finalist": return "text-cyan-600";
    case "Semi-Finalist": return "text-rose-700";
    case "Quarter-Finalist": return "text-pink-600";
    case "Group Stage": return "text-teal-700";
    case "Honourable Mention": return "text-pink-700";
    case "Nominee": return "text-orange-600";
    case "Disqualified": return "text-red-600";
    case "Withdrawn": return "text-slate-500";
    case "Undecided": return "text-slate-500";
    default: return "text-slate-500";
  }
};

const getStatusBgClass = (status: string, active: boolean) => {
  const p = active ? "bg" : "hover:bg";
  const o = active ? "/10" : "/5";
  switch (status) {
    case "All": return `${p}-[#0177cf]${o}`;
    case "In Consideration": return `${p}-emerald-500${o}`;
    case "Under Review": return `${p}-blue-500${o}`;
    case "Selected": return `${p}-teal-500${o}`;
    case "Not Selected":
    case "Disqualified": return `${p}-red-500${o}`;
    case "Award/Prize Winner":
    case "Winner": return `${p}-amber-500${o}`;
    case "Finalist":
    case "Semi-Finalist": return `${p}-rose-500${o}`;
    case "Quarter-Finalist":
    case "Honourable Mention": return `${p}-pink-500${o}`;
    case "Nominee": return `${p}-orange-500${o}`;
    case "Withdrawn": return `${p}-slate-500${o}`;
    default: return `${p}-slate-500${o}`;
  }
};

const getStatusIcon = (status: string, className = "w-3.5 h-3.5") => {
  switch (status) {
    case "All":
      return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
    case "In Consideration":
      return <svg className={`${className} fill-current`} viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg>;
    case "Under Review":
      return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 2v6a4 4 0 002 3.46l.04.02a4 4 0 010 6.94l-.04.02A4 4 0 006 22h12a4 4 0 002-3.56l-.04-.02a4 4 0 010-6.94l.04-.02A4 4 0 0018 8V2H6zM6 12h12" /></svg>;
    case "Selected":
      return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
    case "Not Selected":
      return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636L5.636 18.364" /></svg>;
    case "Award/Prize Winner":
    case "Winner":
      return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 15a3 3 0 100-6 3 3 0 000 6zm0 0v6M9 21h6M4 9h16" /></svg>;
    case "Finalist":
    case "Semi-Finalist":
    case "Quarter-Finalist":
      return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.25 3H6.75A2.25 2.25 0 004.5 5.25v16.5L12 16.5l7.5 5.25V5.25A2.25 2.25 0 0017.25 3z" /><path fill="currentColor" d="M12 8.5l.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.8-1.6.8.3-1.8-1.3-1.2 1.8-.3z" /></svg>;
    case "Nominee":
      return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2.5" /><path fill="currentColor" d="M12 8l.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" /></svg>;
    case "Honourable Mention":
      return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path fill="currentColor" stroke="none" d="M12 9.2c-.4-.7-1.2-.9-1.8-.5-.6.4-.8 1.2-.3 1.8l2.1 2.8 2.1-2.8c.5-.6.3-1.4-.3-1.8-.6-.4-1.4-.2-1.8.5z" /></svg>;
    case "Group Stage":
      return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path strokeLinecap="round" d="M8.2 7.3l7.6 9.4M15.8 7.3L8.2 16.7" /></svg>;
    case "Disqualified":
      return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636L5.636 18.364" /></svg>;
    case "Withdrawn":
      return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M7 17L17 7M5 12L12 5M12 19L19 12" /></svg>;
    case "Undecided":
      return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" strokeLinejoin="round" d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2M12 17h.01" /></svg>;
    default:
      return <svg className={`${className} fill-current`} viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg>;
  }
};

/* ── Interfaces ──────────────────────────────────────── */
interface CategoryEntry { category: string; amount: number; note?: string; }
interface JudgeReview { score: number; comment: string; recommendation: "Recommend" | "Consider" | "Reject"; }
interface Submission {
  id: string; project: string; image: string; creator: string; email: string; phone: string;
  address: string; city: string; country: string; runtime: string;
  categories: CategoryEntry[]; discountCode?: string; discountAmount?: number; totalPaid: number;
  lastDeadline: string; submitted: string; submissionStatus: string; selectionStatus: string;
  trackingNumber: string; statusNote: string; judgeAssigned: string; judgeId: string; judgeReview?: JudgeReview;
  isArchived: boolean; downloadRequestStatus?: string | null; downloadRequestId?: string | null; screenerUrl?: string; hasScreener?: boolean; screenerPasswordRequired?: boolean; downloadPermission?: string;
  prizeAmount?: number | null; prizeCurrency?: string | null; prizeCreditedAt?: string | null; festivalCurrency?: string | null;
  // The creator's optional pitch note from checkout — read-only here, shown
  // through the "View Cover Letter" button below rather than inline.
  coverLetter?: string | null;
  // Student submissions: the institute ID card (fetched on demand) and its review state.
  isStudentSubmission?: boolean;
  studentIdStatus?: string | null;
  // Answers to this festival's own Submission Form, if it has one — a
  // separate system from the cover letter above and from the judge-facing
  // Judging Form.
  submissionFormAnswers?: SubmissionFormAnswerSnapshot[] | null;
  // A withdrawal request pending admin review (from either side) — see
  // docs/refund-system-plan.md §5.2. submissionStatus itself doesn't change
  // until that resolves.
  withdrawalPending: boolean;
  // "pending_organizer" = creator asked to withdraw and is waiting on the
  // organizer's "Withdraw Accept & Refund"; "pending_admin" = accepted, waiting
  // on admin's final confirmation.
  withdrawalStatus?: "pending_organizer" | "pending_admin" | null;
  withdrawalRequestedBy?: string | null;
  withdrawalReason?: string | null;
  deadlineAt?: string | null;
}

/* ── Inline status dropdown (action row) ─────────────── */
const DROPDOWN_COLORS = {
  emerald: "text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/8 hover:bg-emerald-500/15 hover:border-emerald-500/50",
  amber: "text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/8 hover:bg-amber-500/15 hover:border-amber-500/50",
  violet: "text-violet-600 dark:text-violet-400 border-violet-500/30 bg-violet-500/8 hover:bg-violet-500/15 hover:border-violet-500/50",
  slate: "text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-primary/40",
};

function StatusDropdown({ label, value, options, onChange, onAddJudge, color = "slate", fullWidth = false, disabled = false }: {
  label: string; value: string; options: string[]; onChange: (v: string) => void;
  onAddJudge?: () => void; color?: keyof typeof DROPDOWN_COLORS; fullWidth?: boolean; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // Positioned via a portal so the menu isn't a descendant of the table's
  // overflow-x-auto wrapper — an absolutely-positioned menu inside that
  // wrapper extends its scrollable content box, which forces a local
  // vertical scrollbar (overflow-x and overflow-y can't independently stay
  // "visible") and that in turn squeezes the table into horizontal overflow.
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const realOptions = options.filter(o => o !== "Unassigned");
  const showAddJudge = !!onAddJudge;
  const colorCls = DROPDOWN_COLORS[color];

  const toggleOpen = () => {
    if (disabled) return;
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setMenuPos({ top: rect.bottom + 4, left: rect.left });
    }
    setOpen(o => !o);
  };

  useEffect(() => {
    if (!open) return;
    // Scrolling the (possibly long, e.g. Selection Status) option list itself
    // fires a scroll event too — only close for a scroll outside the menu,
    // i.e. the page/table moving under the portal-positioned menu.
    const close = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return;
      setOpen(false);
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <div className={`relative ${fullWidth ? "w-full" : ""}`}>
      <button
        ref={btnRef}
        onClick={toggleOpen}
        disabled={disabled}
        className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold transition-all whitespace-nowrap ${fullWidth ? "w-full" : ""} ${colorCls} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <svg className="w-3 h-3 opacity-70" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a2 2 0 012-2z" /></svg>
        {label}
        <svg className={`w-3 h-3 opacity-70 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
      </button>
      {open && menuPos && createPortal(
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div
            ref={menuRef}
            style={{ top: menuPos.top, left: menuPos.left }}
            className="fixed w-52 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl z-40 p-1 max-h-60 overflow-y-auto no-scrollbar"
          >
            {options.map(opt => (
              <button key={opt} onClick={() => { onChange(opt); setOpen(false); }}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-between ${value === opt ? "bg-primary/8 text-accent" : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"}`}>
                {opt}
                {value === opt && <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
              </button>
            ))}
            {showAddJudge && (
              <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1">
                <button
                  onClick={() => { setOpen(false); onAddJudge!(); }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold text-accent hover:bg-primary/8 transition-colors flex items-center gap-2"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                  Add a Judge
                </button>
              </div>
            )}
          </div>
        </>,
        document.body
      )}
    </div>
  );
}

/* ── Expanded detail ─────────────────────────────────── */
function ExpandedDetail({ s, onUpdate, onPrizeAwarded, onNavigate, onToggleArchive, judgeOptions }: { s: Submission; onUpdate: (id: string, patch: Partial<Submission>) => void; onPrizeAwarded: (id: string, patch: Partial<Submission>) => void; onNavigate: (section: OrgNavSection) => void; onToggleArchive: (id: string) => void; judgeOptions: string[] }) {
  const [note, setNote] = useState(s.statusNote);
  const [judge, setJudge] = useState(s.judgeAssigned);
  const [noteSaved, setNoteSaved] = useState(false);
  const [requestingDownload, setRequestingDownload] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [showEmbed, setShowEmbed] = useState(false);
  // Withdrawn (with a refund already issued, or in progress) is locked
  // entirely on the organizer side — matches the server-side guard in
  // organizer/submissions/[id]/route.ts (docs/refund-system-plan.md §7).
  const locked = s.submissionStatus === "Withdrawn";
  const [showWithdrawAccept, setShowWithdrawAccept] = useState(false);
  const [acceptingWithdraw, setAcceptingWithdraw] = useState(false);
  const [withdrawAcceptError, setWithdrawAcceptError] = useState("");

  // The accept button only exists while a creator's withdrawal request is waiting
  // on the organizer and the last deadline hasn't passed.
  const deadlinePassed = !!s.deadlineAt && new Date(s.deadlineAt).getTime() + 24 * 60 * 60 * 1000 <= new Date().getTime();
  const canAcceptWithdraw = s.withdrawalStatus === "pending_organizer" && s.withdrawalRequestedBy === "creator" && !deadlinePassed && !locked;

  const handleWithdrawAccept = async () => {
    setAcceptingWithdraw(true);
    setWithdrawAcceptError("");
    try {
      const res = await fetch(`/api/v1/organizer/submissions/${s.id}/withdraw-accept`, { method: "PATCH" });
      const json = await res.json().catch(() => null);
      if (!res.ok) { setWithdrawAcceptError(json?.error?.message ?? "Couldn't accept the withdrawal."); return; }
      onPrizeAwarded(s.id, { withdrawalStatus: "pending_admin" });
      setShowWithdrawAccept(false);
    } finally {
      setAcceptingWithdraw(false);
    }
  };
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [screenerPassword, setScreenerPassword] = useState("");
  const [screenerError, setScreenerError] = useState("");
  const [unlockingScreener, setUnlockingScreener] = useState(false);
  const [unlockedScreenerUrl, setUnlockedScreenerUrl] = useState("");
  const screenerUrl = unlockedScreenerUrl || s.screenerUrl || "";

  const handleViewClick = () => {
    if (s.screenerPasswordRequired && !unlockedScreenerUrl) {
      setScreenerPassword("");
      setScreenerError("");
      setShowPasswordPrompt(true);
      return;
    }
    setShowEmbed(true);
  };

  const unlockScreener = async () => {
    if (!screenerPassword.trim()) { setScreenerError("Enter the project password."); return; }
    setUnlockingScreener(true);
    setScreenerError("");
    try {
      const res = await fetch(`/api/v1/organizer/submissions/${s.id}/screener`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: screenerPassword }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) { setScreenerError(json?.error?.message ?? "Couldn't verify the password."); return; }
      setUnlockedScreenerUrl(json.data.screenerUrl ?? "");
      setShowPasswordPrompt(false);
      setScreenerPassword("");
      setShowEmbed(true);
    } finally {
      setUnlockingScreener(false);
    }
  };
  const [showCoverLetter, setShowCoverLetter] = useState(false);
  const [showStudentId, setShowStudentId] = useState(false);
  const [showSubmissionForm, setShowSubmissionForm] = useState(false);
  const [pendingPrizeStatus, setPendingPrizeStatus] = useState<string | null>(null);


  const handleSelectionStatusChange = (v: string) => {
    if (WINNER_SELECTION_STATUSES.has(v) && !s.prizeCreditedAt) {
      setPendingPrizeStatus(v);
    } else {
      onUpdate(s.id, { selectionStatus: v });
    }
  };

  const saveNote = () => {
    onUpdate(s.id, { statusNote: note, judgeAssigned: judge });
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 2000);
  };

  const handleRequestDownload = async () => {
    if (s.downloadPermission === "allow") {
      setDownloading(true);
      setDownloadError("");
      try {
        const res = await fetch(`/api/v1/organizer/submissions/${s.id}/download`);
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          setDownloadError(json?.error?.message ?? "Couldn't fetch the download link.");
          return;
        }
        window.open(json.data.url, "_blank");
      } finally {
        setDownloading(false);
      }
      return;
    }
    if (s.downloadRequestStatus === "Approved") {
      if (!s.downloadRequestId) return;
      setDownloading(true);
      setDownloadError("");
      try {
        const res = await fetch(`/api/v1/organizer/download-requests/${s.downloadRequestId}/download`);
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          setDownloadError(json?.error?.message ?? "Couldn't fetch the download link.");
          return;
        }
        window.open(json.data.url, "_blank");
      } finally {
        setDownloading(false);
      }
      return;
    }
    if (s.downloadRequestStatus) return;
    setRequestingDownload(true);
    try {
      const res = await fetch(`/api/v1/organizer/submissions/${s.id}/download-request`, { method: "POST" });
      const json = await res.json().catch(() => null);
      onUpdate(s.id, { downloadRequestStatus: json?.data?.status ?? "Pending" });
    } finally {
      setRequestingDownload(false);
    }
  };

  const subtotal = s.categories.reduce((sum, c) => sum + c.amount, 0);

  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="overflow-hidden"
    >
      <div className="bg-slate-50/60 dark:bg-slate-900/30 p-5">

        {/* ── Header box ── */}
        <div className="bg-white dark:bg-slate-950/50 rounded-lg border border-slate-200/60 dark:border-slate-800/60 shadow-xs mb-5 flex items-stretch overflow-hidden">
          {/* Gradient tile */}
          <div className="w-20 shrink-0 bg-gradient-to-br from-slate-600 to-slate-800 flex flex-col items-center justify-center relative overflow-hidden border-r border-slate-200/60 dark:border-slate-800/60">
            <div className="absolute inset-0 bg-black/25" />
            {s.image ? (
              <img src={s.image} alt={s.project} className="absolute inset-0 w-full h-full object-cover" />
            ) : (
              <>
                <svg className="relative z-10 w-6 h-6 text-white/90" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" /></svg>
                <span className="relative z-10 text-[7px] font-black uppercase tracking-wider text-white/70 mt-0.5">Film</span>
              </>
            )}
          </div>

          {/* Project info + tracking chip */}
          <div className="flex-1 flex items-center justify-between gap-4 p-4 min-w-0">
            <div className="flex-1 min-w-0">
              <h3 className="font-serif font-black text-slate-900 dark:text-white text-base leading-tight truncate">{s.project}</h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-medium mt-0.5 flex items-center gap-1.5">
                <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                {s.address}, {s.city}, {s.country}
              </p>
              <div className="flex items-center gap-4 mt-1.5">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Creator</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-white ml-1.5">{s.creator}</span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Runtime</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-white ml-1.5">{s.runtime}</span>
                </div>
              </div>
            </div>
            {/* Tracking chip */}
            <div className="shrink-0 flex flex-col items-end gap-1">
              <span className="text-[9px] text-slate-400 uppercase tracking-widest font-bold">Tracking ID</span>
              <span className="font-mono font-black text-slate-800 dark:text-slate-100 text-lg leading-none">{s.trackingNumber}</span>
              <button
                onClick={() => onToggleArchive(s.id)}
                disabled={locked}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-black uppercase tracking-wider transition-all ${s.isArchived ? "text-amber-500 border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20" : "text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-amber-500/40 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900 dark:hover:border-amber-700 dark:hover:text-amber-400"} ${locked ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  {s.isArchived
                    ? <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15M9 12l3-3m0 0l3 3m-3-3V15" />
                    : <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-19.5 0A2.25 2.25 0 004.5 15h15a2.25 2.25 0 002.25-2.25m-19.5 0v.25A2.25 2.25 0 004.5 15.25h15a2.25 2.25 0 002.25-2.25v-.25M9 3h6m-3 0v3M3.75 6h16.5" />
                  }
                </svg>
                {s.isArchived ? "Unarchive" : "Archive"}
              </button>
            </div>
          </div>
        </div>

        {/* ── 12-col grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

          {/* Left: 8 cols */}
          <div className="lg:col-span-8 flex flex-col gap-4">

            {/* Date timeline */}
            <div className="bg-white dark:bg-slate-950/50 rounded-lg border border-slate-200/60 dark:border-slate-800/60 p-3.5 shadow-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 gap-x-0 relative">
                <div className="absolute top-4 left-[calc(12.5%+2px)] right-[calc(12.5%+2px)] h-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />
                {[
                  {
                    label: "Last Deadline", date: s.lastDeadline, sub: "Entry closed",
                    icon: <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>,
                    color: "text-amber-500 bg-amber-500/10 border-amber-500/25",
                  },
                  {
                    label: "Submitted", date: s.submitted, sub: "Application sent",
                    icon: <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
                    color: "text-accent bg-primary/10 border-primary/25",
                  },
                  {
                    label: "Submission", date: s.submissionStatus, sub: "Current status",
                    icon: getStatusIcon(s.submissionStatus, "w-3.5 h-3.5"),
                    color: `${getStatusColorClass(s.submissionStatus)} ${getStatusBgClass(s.submissionStatus, true)} border-current/25`,
                  },
                  {
                    label: "Selection", date: s.selectionStatus, sub: "Selection result",
                    icon: getStatusIcon(s.selectionStatus, "w-3.5 h-3.5"),
                    color: `${getStatusColorClass(s.selectionStatus)} ${getStatusBgClass(s.selectionStatus, true)} border-current/25`,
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

            {/* Contact cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white dark:bg-slate-950/50 rounded-lg border border-slate-200/60 dark:border-slate-800/60 overflow-hidden shadow-xs flex items-center gap-3 px-4 py-3 text-xs">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                </div>
                <div className="min-w-0">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Email</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200 truncate block">{s.email}</span>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-950/50 rounded-lg border border-slate-200/60 dark:border-slate-800/60 overflow-hidden shadow-xs flex items-center gap-3 px-4 py-3 text-xs">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800/50 flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4 text-slate-500 dark:text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                </div>
                <div className="min-w-0">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Phone</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200 truncate block">{s.phone}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            {locked && (
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2">
                This submission was withdrawn — it&rsquo;s now locked and can no longer be edited.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <StatusDropdown label="Submission Status" value={s.submissionStatus} options={[...SUBMISSION_STATUSES]} onChange={v => onUpdate(s.id, { submissionStatus: v })} color="amber" disabled={locked} />
              <StatusDropdown label="Selection Status" value={s.selectionStatus} options={[...SELECTION_STATUSES]} onChange={handleSelectionStatusChange} color="emerald" disabled={locked} />
              <StatusDropdown
                label={judge && judge !== "Unassigned" ? judge : "Assign Judge"}
                value={judge || "Unassigned"}
                options={judgeOptions}
                onChange={v => setJudge(v === "Unassigned" ? "" : v)}
                onAddJudge={() => onNavigate("manage-judges")}
                color="violet"
                disabled={locked}
              />
              {(s.screenerUrl || s.hasScreener) && (
                <button
                  onClick={handleViewClick}
                  disabled={locked}
                  className="shrink-0 px-3 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-primary/40 hover:text-accent transition-all flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-slate-200 dark:disabled:hover:border-slate-700 disabled:hover:text-slate-600 dark:disabled:hover:text-slate-300"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                  View
                </button>
              )}
              <button
                onClick={handleRequestDownload}
                disabled={locked || requestingDownload || downloading || (s.downloadPermission !== "allow" && !!s.downloadRequestStatus && s.downloadRequestStatus !== "Approved")}
                className="shrink-0 px-3 py-2 rounded-lg text-xs font-bold text-accent border border-primary/25 bg-primary/5 hover:bg-primary/10 hover:border-primary/40 transition-all flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                {s.downloadPermission === "allow"
                  ? (downloading ? "Preparing…" : "Download")
                  : !s.downloadRequestStatus
                  ? (requestingDownload ? "Requesting…" : "Request Download")
                  : s.downloadRequestStatus === "Approved"
                  ? (downloading ? "Preparing…" : "Download")
                  : `Download: ${s.downloadRequestStatus}`}
              </button>
              {canAcceptWithdraw && (
                <button
                  onClick={() => { setWithdrawAcceptError(""); setShowWithdrawAccept(true); }}
                  className="shrink-0 px-3 py-2 rounded-lg text-xs font-bold text-red-600 dark:text-red-400 border border-red-500/30 bg-red-500/5 hover:bg-red-500/10 transition-all flex items-center gap-1.5 whitespace-nowrap"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a5 5 0 015 5v2M3 10l4-4m-4 4l4 4" /></svg>
                  Withdraw Accept &amp; Refund
                </button>
              )}
              {s.withdrawalStatus === "pending_admin" && !locked && (
                <span className="shrink-0 px-3 py-2 rounded-lg text-xs font-bold text-amber-600 dark:text-amber-400 border border-amber-500/30 bg-amber-500/8 whitespace-nowrap">
                  Withdrawal: Awaiting Admin
                </span>
              )}
              {s.coverLetter && (
                <button
                  onClick={() => setShowCoverLetter(true)}
                  className="shrink-0 px-3 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-primary/40 hover:text-accent transition-all flex items-center gap-1.5 whitespace-nowrap"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  View Cover Letter
                </button>
              )}
              {s.isStudentSubmission && (
                <button
                  onClick={() => setShowStudentId(true)}
                  className={`shrink-0 px-3 py-2 rounded-lg text-xs font-bold border flex items-center gap-1.5 whitespace-nowrap transition-all ${
                    s.studentIdStatus === "rejected"
                      ? "text-red-600 dark:text-red-400 border-red-500/30 bg-red-500/5"
                      : s.studentIdStatus === "accepted"
                        ? "text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/5"
                        : "text-violet-600 dark:text-violet-400 border-violet-500/30 bg-violet-500/5 hover:bg-violet-500/10"
                  }`}
                >
                  Student ID · {s.studentIdStatus === "accepted" ? "Accepted" : s.studentIdStatus === "rejected" ? "Rejected" : "Review"}
                </button>
              )}
              {s.submissionFormAnswers && s.submissionFormAnswers.length > 0 && (
                <button
                  onClick={() => setShowSubmissionForm(true)}
                  className="shrink-0 px-3 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-primary/40 hover:text-accent transition-all flex items-center gap-1.5 whitespace-nowrap"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  View Submission Form
                </button>
              )}
              {s.prizeCreditedAt ? (
                <span className="shrink-0 px-3 py-2 rounded-lg text-xs font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 bg-emerald-500/8 flex items-center gap-1.5 whitespace-nowrap">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
                  Prize Awarded: {formatMoney(Number(s.prizeAmount ?? 0), s.prizeCurrency)}
                </span>
              ) : WINNER_SELECTION_STATUSES.has(s.selectionStatus) && (
                <button
                  onClick={() => setPendingPrizeStatus(s.selectionStatus)}
                  className="shrink-0 px-3 py-2 rounded-lg text-xs font-bold text-amber-600 dark:text-amber-400 border border-amber-500/30 bg-amber-500/8 hover:bg-amber-500/15 transition-all flex items-center gap-1.5 whitespace-nowrap"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
                  Send Prize
                </button>
              )}
              <button onClick={saveNote} disabled={locked} className="shrink-0 btn-red px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed">
                {noteSaved ? "✓ Saved" : "Save Changes"}
              </button>
            </div>
            {downloadError && <p className="text-xs text-red-500 font-semibold">{downloadError}</p>}
            {showWithdrawAccept && typeof document !== "undefined" && createPortal(
              <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => !acceptingWithdraw && setShowWithdrawAccept(false)}>
                <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-xl shadow-2xl p-5 border border-slate-200 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
                  <h3 className="font-serif font-black text-slate-900 dark:text-white text-base">Accept withdrawal &amp; refund?</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    The creator asked to withdraw &ldquo;{s.project}&rdquo;{s.withdrawalReason ? <>: <span className="font-semibold text-slate-700 dark:text-slate-200">&ldquo;{s.withdrawalReason}&rdquo;</span></> : "."}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    Accepting sends this to the admin for final confirmation. Once the admin confirms, the refund is issued, the submission becomes <b>Withdrawn</b> and the selection status becomes <b>Undecided</b>.
                  </p>
                  {withdrawAcceptError && <p className="text-xs text-red-500 font-semibold mt-2">{withdrawAcceptError}</p>}
                  <div className="flex justify-end gap-2 mt-4">
                    <button type="button" onClick={() => setShowWithdrawAccept(false)} disabled={acceptingWithdraw} className="px-3 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">Cancel</button>
                    <button type="button" onClick={handleWithdrawAccept} disabled={acceptingWithdraw} className="btn-red px-3 py-2 rounded-lg text-xs font-bold disabled:opacity-60">{acceptingWithdraw ? "Sending…" : "Accept & Send to Admin"}</button>
                  </div>
                </div>
              </div>,
              document.body
            )}
            {showEmbed && screenerUrl && (
              <VideoEmbedModal title={s.project} url={screenerUrl} onClose={() => setShowEmbed(false)} />
            )}
            {showPasswordPrompt && typeof document !== "undefined" && createPortal(
              <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowPasswordPrompt(false)}>
                <form
                  className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-xl shadow-2xl p-5 border border-slate-200 dark:border-slate-800"
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={(e) => { e.preventDefault(); unlockScreener(); }}
                >
                  <h3 className="font-serif font-black text-slate-900 dark:text-white text-base">Password required</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-3">&ldquo;{s.project}&rdquo; is password protected. Enter the password to view it.</p>
                  <input
                    type="password"
                    autoFocus
                    value={screenerPassword}
                    onChange={(e) => setScreenerPassword(e.target.value)}
                    placeholder="Project password"
                    className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary"
                  />
                  {screenerError && <p className="text-xs text-red-500 font-semibold mt-2">{screenerError}</p>}
                  <div className="flex justify-end gap-2 mt-4">
                    <button type="button" onClick={() => setShowPasswordPrompt(false)} className="px-3 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">Cancel</button>
                    <button type="submit" disabled={unlockingScreener} className="btn-red px-3 py-2 rounded-lg text-xs font-bold disabled:opacity-60">{unlockingScreener ? "Verifying…" : "Unlock & View"}</button>
                  </div>
                </form>
              </div>,
              document.body
            )}
            {showStudentId && s.isStudentSubmission && (
              <StudentIdModal
                submissionId={s.id}
                title={s.project}
                role="organizer"
                canReview={!locked}
                onClose={() => setShowStudentId(false)}
                onReviewed={(result) => onPrizeAwarded(s.id, { studentIdStatus: result.studentIdStatus, submissionStatus: result.submissionStatus, statusNote: result.statusNote })}
              />
            )}
            {showCoverLetter && s.coverLetter && (
              <CoverLetterModal title={s.project} coverLetter={s.coverLetter} onClose={() => setShowCoverLetter(false)} />
            )}
            {showSubmissionForm && s.submissionFormAnswers && (
              <SubmissionFormAnswersModal title={s.project} answers={s.submissionFormAnswers} onClose={() => setShowSubmissionForm(false)} />
            )}
            {pendingPrizeStatus && (
              <AwardPrizeModal
                submissionId={s.id}
                creatorName={s.creator}
                currency={s.festivalCurrency}
                newStatus={pendingPrizeStatus}
                onClose={() => setPendingPrizeStatus(null)}
                onSkip={() => {
                  onUpdate(s.id, { selectionStatus: pendingPrizeStatus });
                  setPendingPrizeStatus(null);
                }}
                onAwarded={(patch) => {
                  onPrizeAwarded(s.id, { selectionStatus: pendingPrizeStatus, ...patch });
                  setPendingPrizeStatus(null);
                }}
              />
            )}

            {/* Judge Review Card */}
            {judge && judge !== "Unassigned" && (
              <div className="bg-white dark:bg-slate-950/50 rounded-lg border border-violet-500/25 shadow-sm overflow-hidden">
                {/* Header: judge avatar + name on left, recommendation badge on right */}
                <div className="flex items-center justify-between px-5 py-3 border-b border-violet-500/12 bg-gradient-to-r from-violet-500/8 to-transparent">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-violet-700 flex items-center justify-center text-white text-xs font-black shrink-0 shadow-sm shadow-violet-500/20">
                      {judge.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-800 dark:text-white leading-tight">{judge}</p>
                        <div className="flex items-center gap-1">
                          <svg className="w-3 h-3 text-violet-400" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a2 2 0 012-2z" /></svg>
                          <span className="text-[9px] font-black text-violet-400 uppercase tracking-wider">Judge Review</span>
                        </div>
                      </div>
                      {/* <p className="text-[10px] text-slate-400 font-medium">Assigned Judge</p> */}
                    </div>
                  </div>
                  {s.judgeReview && (
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border ${s.judgeReview.recommendation === "Recommend"
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                      : s.judgeReview.recommendation === "Consider"
                        ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                        : "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25"
                      }`}>
                      {s.judgeReview.recommendation === "Recommend"
                        ? <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                        : s.judgeReview.recommendation === "Consider"
                          ? <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>
                          : <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                      }
                      {s.judgeReview.recommendation}
                    </span>
                  )}
                </div>

                <div className="p-5">
                  {s.judgeReview ? (
                    <div className="flex flex-col sm:flex-row gap-5">
                      {/* Left: comment */}
                      <div className="flex-1 min-w-0 flex flex-col gap-2">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Comments</span>
                        <div className="relative bg-slate-50 dark:bg-slate-900/40 rounded-lg border border-slate-200/60 dark:border-slate-800/50 px-4 py-3.5 flex-1">
                          <svg className="absolute top-3 left-3 w-4 h-4 text-violet-300 dark:text-violet-800 opacity-60" fill="currentColor" viewBox="0 0 24 24"><path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" /></svg>
                          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pl-5 italic">{s.judgeReview.comment}</p>
                        </div>
                      </div>

                      {/* Right: score box + "Judge Review" label at bottom */}
                      <div className="flex flex-col items-center gap-3 sm:w-36 shrink-0">
                        <div className="w-full bg-slate-50 dark:bg-slate-900/60 rounded-lg border border-slate-200/60 dark:border-slate-800/60 px-4 py-3 flex flex-col items-center gap-1.5">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Score</span>
                          <div className="flex items-end gap-1">
                            <span className="text-3xl font-black text-slate-900 dark:text-white leading-none">{s.judgeReview.score}</span>
                            <span className="text-sm font-bold text-slate-400 mb-0.5">/10</span>
                          </div>
                          <div className="flex items-center gap-0.5 mt-0.5">
                            {Array.from({ length: 10 }, (_, i) => (
                              <svg key={i} className={`w-2.5 h-2.5 ${i < s.judgeReview!.score ? "text-amber-400" : "text-slate-200 dark:text-slate-700"}`} fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-4 py-2">
                      <p className="text-xs text-slate-400">Review not submitted yet — score and comments will appear here once the judge completes their evaluation.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right: 4 cols — Receipt card */}
          <div className="lg:col-span-4 relative">
            <div className="absolute -left-2.5 top-[45%] w-5 h-5 rounded-full bg-slate-50 dark:bg-[#0b0e13] border border-slate-200/60 dark:border-slate-800/60 hidden lg:block z-10" />
            <div className="absolute -right-2.5 top-[45%] w-5 h-5 rounded-full bg-slate-50 dark:bg-[#0b0e13] border border-slate-200/60 dark:border-slate-800/60 hidden lg:block z-10" />

            <div className="bg-white dark:bg-slate-950/50 rounded-lg border border-slate-200/60 dark:border-slate-800/60 shadow-xs h-full flex flex-col overflow-hidden">
              {/* Receipt header */}
              <div className="px-5 pt-5 pb-4 border-b border-dashed border-slate-200 dark:border-slate-800/80">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800/50 flex items-center justify-center shrink-0">
                      <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Category</span>
                  </div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest pr-3">Amount</span>
                </div>
              </div>

              {/* Receipt body */}
              <div className="px-5 py-4 flex-1 space-y-4">
                <div className="flex flex-col gap-1.5">
                  {s.categories.map((c, i) => (
                    <div key={i} className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/50 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <span className="truncate block">{c.category}</span>
                        {c.note && <span className="text-[10px] text-slate-400">({c.note})</span>}
                      </div>
                      <span className="shrink-0 font-bold">{formatMoney(c.amount, s.festivalCurrency)}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 pt-1 border-t border-dashed border-slate-200 dark:border-slate-800/80">
                  {(s.categories.length > 1 || !!s.discountCode) && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500 dark:text-slate-400">{s.categories.length > 1 ? `Entry Fees (x${s.categories.length})` : "Entry Fee"}</span>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{formatMoney(subtotal, s.festivalCurrency)}</span>
                    </div>
                  )}
                  {s.discountCode && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-emerald-600">Used Code: {s.discountCode}</span>
                      <span className="text-xs font-bold text-emerald-600">−{formatMoney(s.discountAmount ?? 0, s.festivalCurrency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-1.5 border-t border-slate-100 dark:border-slate-800/60">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Total Paid</span>
                    <span className="text-lg font-extrabold text-accent leading-none">{formatMoney(s.totalPaid, s.festivalCurrency)}</span>
                  </div>
                </div>
              </div>

              {/* Receipt footer */}
              <div className="px-5 pt-3 pb-5 border-t border-dashed border-slate-200 dark:border-slate-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Verified Payment</span>
                  <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                    Success
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Status note for creator ── */}
        <div className="mt-5">
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
            Note <span className="text-slate-300 dark:text-slate-600 normal-case font-bold">(visible to creator)</span>
          </label>
          <textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            rows={3}
            disabled={locked}
            placeholder="Write a message to the creator about their submission status, screening instructions, award details, etc…"
            className="w-full bg-white dark:bg-slate-950/50 border border-slate-200/60 dark:border-slate-700 rounded-lg px-4 py-3 text-xs text-slate-700 dark:text-slate-200 placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none focus:border-primary transition-colors resize-none leading-relaxed disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

      </div>
    </motion.div>
  );
}

/* ── Main panel ──────────────────────────────────────── */
export default function OrgSubmissionsPanel({ onNavigate = () => { } }: { onNavigate?: (section: OrgNavSection) => void }) {
  const [filter, setFilter] = useState("All");
  const [seasonFilter, setSeasonFilter] = useState<DateFilterValue>(DEFAULT_DATE_FILTER);
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<"csv" | "excel" | "pdf">("csv");
  const [exportPreset, setExportPreset] = useState<"all" | "7d" | "1m" | "6m" | "custom">("all");
  const [exportFrom, setExportFrom] = useState("");
  const [exportTo, setExportTo] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(8);
  const [perPageOpen, setPerPageOpen] = useState(false);

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [judgeOptions, setJudgeOptions] = useState<{ name: string; id: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [subsRes, judgesRes] = await Promise.all([
        fetch("/api/v1/organizer/submissions"),
        fetch("/api/v1/organizer/judges"),
      ]);
      const subsJson = await subsRes.json().catch(() => ({ data: [] }));
      const judgesJson = await judgesRes.json().catch(() => ({ data: [] }));
      setSubmissions(subsJson.data ?? []);
      setJudgeOptions((judgesJson.data ?? []).map((j: { id: string; name: string }) => ({ id: j.id, name: j.name })));
      setLoading(false);
    })();
  }, []);

  const [withdrawTarget, setWithdrawTarget] = useState<Submission | null>(null);
  const [withdrawReason, setWithdrawReason] = useState("");
  const [withdrawSubmitting, setWithdrawSubmitting] = useState(false);
  const [withdrawError, setWithdrawError] = useState("");
  const [updateError, setUpdateError] = useState("");

  const updateSub = (id: string, patch: Partial<Submission>) => {
    // "Withdrawn" is no longer settable directly — it requires a reason and
    // goes through admin approval (see organizer/submissions/[id]/
    // withdraw-request/route.ts and docs/refund-system-plan.md §5.2).
    // Nothing here is applied optimistically; the dialog below does the
    // actual request on confirm.
    if (patch.submissionStatus === "Withdrawn") {
      const sub = submissions.find(s => s.id === id);
      if (sub) {
        setWithdrawTarget(sub);
        setWithdrawReason("");
        setWithdrawError("");
      }
      return;
    }

    const previous = submissions.find(s => s.id === id);
    setUpdateError("");
    setSubmissions(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s));

    const body: Record<string, unknown> = {};
    if (patch.submissionStatus) body.submissionStatus = patch.submissionStatus;
    if (patch.selectionStatus) body.selectionStatus = patch.selectionStatus;
    if (patch.statusNote !== undefined) body.statusNote = patch.statusNote;
    if (patch.isArchived !== undefined) body.isArchived = patch.isArchived;
    if (patch.judgeAssigned !== undefined) {
      const match = judgeOptions.find(j => j.name === patch.judgeAssigned);
      body.judgeId = match ? match.id : null;
    }
    if (Object.keys(body).length === 0) return;

    fetch(`/api/v1/organizer/submissions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then(async (res) => {
        if (!res.ok) {
          // Roll back the optimistic change (e.g. the submission was
          // withdrawn/locked server-side — see docs/refund-system-plan.md §7)
          // and surface why, instead of silently discarding the edit.
          if (previous) setSubmissions(prev => prev.map(s => s.id === id ? previous : s));
          const json = await res.json().catch(() => null);
          setUpdateError(json?.error?.message ?? "That change couldn't be saved.");
          return;
        }
        if (("selectionStatus" in body || "isArchived" in body) && typeof window !== "undefined") {
          window.dispatchEvent(new Event(SUBMISSIONS_UPDATED_EVENT));
        }
      })
      .catch(() => {
        if (previous) setSubmissions(prev => prev.map(s => s.id === id ? previous : s));
        setUpdateError("That change couldn't be saved.");
      });
  };

  const confirmWithdraw = async () => {
    if (!withdrawTarget) return;
    if (!withdrawReason.trim()) {
      setWithdrawError("A reason is required.");
      return;
    }
    setWithdrawSubmitting(true);
    setWithdrawError("");
    try {
      const res = await fetch(`/api/v1/organizer/submissions/${withdrawTarget.id}/withdraw-request`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: withdrawReason.trim() }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setWithdrawError(json?.error?.message ?? "Something went wrong.");
        return;
      }
      setSubmissions(prev => prev.map(s => s.id === withdrawTarget.id ? { ...s, withdrawalPending: true } : s));
      setWithdrawTarget(null);
    } catch {
      setWithdrawError("Something went wrong.");
    } finally {
      setWithdrawSubmitting(false);
    }
  };

  const handlePrizeAwarded = (id: string, patch: Partial<Submission>) => {
    setSubmissions(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s));
  };

  const handleToggleArchive = (id: string) => {
    const target = submissions.find(s => s.id === id);
    if (!target) return;
    updateSub(id, { isArchived: !target.isArchived });
    setExpandedId(null);
  };

  const archivedCount = submissions.filter(s => s.isArchived).length;
  const readyDownloadsCount = submissions.filter(s => s.downloadRequestStatus === "Approved").length;

  const availableSeasons = Array.from(
    new Set(
      submissions
        .map(s => (s.submitted.match(/\d{4}/) || [])[0])
        .filter((y): y is string => !!y)
    )
  ).sort((a, b) => Number(b) - Number(a));

  const filtered = submissions.filter(s => {
    if (showArchived ? !s.isArchived : s.isArchived) return false;
    const matchStatus = filter === "All" || s.selectionStatus === filter || s.submissionStatus === filter;
    const matchSeason = matchesDateFilter(toISODate(s.submitted), seasonFilter);
    const q = search.toLowerCase();
    const matchSearch = s.project.toLowerCase().includes(q) || s.creator.toLowerCase().includes(q) || s.trackingNumber.toLowerCase().includes(q) || s.categories.some(c => c.category.toLowerCase().includes(q));
    return matchStatus && matchSeason && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const activePage = Math.min(page, totalPages);
  const paginated = filtered.slice((activePage - 1) * perPage, activePage * perPage);

  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              My Submissions
              {readyDownloadsCount > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-black bg-[#1cac78] text-white">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  {readyDownloadsCount} ready to download
                </span>
              )}
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">Track, filter and manage all received submissions</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setShowArchived(!showArchived); setPage(1); }}
              className={`text-xs px-3 py-2 flex items-center gap-1.5 rounded-lg border transition-all font-bold ${showArchived
                ? "bg-amber-500/10 text-amber-500 border-amber-500/30 hover:bg-amber-500/20"
                : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80"}`}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                {showArchived
                  ? <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15M9 12l3-3m0 0l3 3m-3-3V15" />
                  : <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-19.5 0A2.25 2.25 0 004.5 15h15a2.25 2.25 0 002.25-2.25m-19.5 0v.25A2.25 2.25 0 004.5 15.25h15a2.25 2.25 0 002.25-2.25v-.25M9 3h6m-3 0v3M3.75 6h16.5" />
                }
              </svg>
              {showArchived ? "Show Active" : "Archived"}
              {archivedCount > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${showArchived ? "bg-amber-500 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}>
                  {archivedCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setExportOpen(true)}
              className="btn-ghost text-xs px-3 py-2 flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" /></svg>
              Download Report
            </button>
          </div>
        </div>

        {updateError && (
          <div className="mb-4 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold">
            <span>{updateError}</span>
            <button onClick={() => setUpdateError("")} className="shrink-0 hover:text-red-800 dark:hover:text-red-300">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6 relative">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              placeholder="Search by project, creator, tracking ID, or category…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="w-full bg-slate-50/50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 rounded-lg pl-9 pr-8 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all"
            />
            <svg className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <SeasonFilter value={seasonFilter} onChange={v => { setSeasonFilter(v); setPage(1); }} availableYears={availableSeasons} />

            {/* Status dropdown */}
            <div className="relative shrink-0">
              <button
                onClick={() => setFilterOpen(o => !o)}
                className="w-full sm:w-56 text-left text-xs font-bold px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 flex items-center justify-between gap-2.5 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-medium">Status:</span>
                  {getStatusIcon(filter, `w-3.5 h-3.5 shrink-0 ${getStatusColorClass(filter)}`)}
                  <span className={`font-black whitespace-nowrap ${getStatusColorClass(filter)}`}>{filter}</span>
                </div>
                <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${filterOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
              </button>
              {filterOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setFilterOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-full sm:w-56 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 shadow-lg p-1 z-40 max-h-64 overflow-y-auto">
                    {ALL_FILTER.map(f => (
                      <button key={f} onClick={() => { setFilter(f); setFilterOpen(false); setPage(1); }}
                        className={`w-full text-left text-xs px-3.5 py-2 rounded-md font-semibold transition-colors flex items-center gap-2 ${filter === f ? `${getStatusBgClass(f, true)} ${getStatusColorClass(f)} font-black` : `${getStatusColorClass(f)} ${getStatusBgClass(f, false)}`}`}>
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
          {loading && (
            <div className="p-4 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
              ))}
            </div>
          )}
          {!loading && paginated.length === 0 && (
            <div className="py-12 text-center text-slate-400 dark:text-slate-500 px-4">
              <svg className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" /></svg>
              <p className="text-sm font-semibold">{showArchived ? "No archived submissions" : "No submissions found"}</p>
              <p className="text-xs mt-1">{showArchived ? "Archive a submission using the button under its tracking ID." : "Try resetting your status filter or search query."}</p>
            </div>
          )}
          {!loading && paginated.map((s) => {
            const open = expandedId === s.id;
            return (
              <div key={s.id} className="border-b border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setExpandedId(open ? null : s.id)}
                  className={`w-full text-left px-4 py-4 transition-colors ${open ? "bg-slate-100/50 dark:bg-slate-800/30" : "hover:bg-slate-50/60 dark:hover:bg-slate-800/20"}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-800 dark:text-white truncate">{s.project}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">{s.trackingNumber} &middot; {s.creator}</p>
                    </div>
                    <svg className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                    </svg>
                  </div>
                  <div className="flex items-center flex-wrap gap-1.5 mt-2.5">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${getStatusBgClass(s.submissionStatus, true)} ${getStatusColorClass(s.submissionStatus)}`}>
                      {getStatusIcon(s.submissionStatus, "w-3 h-3 shrink-0")}
                      {s.submissionStatus}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${getStatusBgClass(s.selectionStatus, true)} ${getStatusColorClass(s.selectionStatus)}`}>
                      {getStatusIcon(s.selectionStatus, "w-3 h-3 shrink-0")}
                      {s.selectionStatus}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-2 text-[11px] text-slate-400">
                    <span className="truncate">
                      {s.categories[0]?.category ?? "—"}
                      {s.categories.length > 1 && <span className="text-accent"> +{s.categories.length - 1}</span>}
                      {" "}&middot; {s.submitted}
                    </span>
                    <span className="font-bold text-slate-700 dark:text-slate-200 shrink-0">${s.totalPaid}</span>
                  </div>
                </button>

                <AnimatePresence>
                  {open && (
                    <ExpandedDetail s={s} onUpdate={updateSub} onPrizeAwarded={handlePrizeAwarded} onNavigate={onNavigate} onToggleArchive={handleToggleArchive} judgeOptions={["Unassigned", ...judgeOptions.map(j => j.name)]} />
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800">
                {["Project", "Creator", "Category", "Date", "Submission Status", "Selection Status", "Paid", ""].map(h => (
                  <th key={h} className="pb-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <>
                  <SkeletonTableRow cols={8} />
                  <SkeletonTableRow cols={8} />
                  <SkeletonTableRow cols={8} />
                  <SkeletonTableRow cols={8} />
                  <SkeletonTableRow cols={8} />
                </>
              )}
              {!loading && paginated.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 dark:text-slate-500">
                    <svg className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" /></svg>
                    <p className="text-sm font-semibold">{showArchived ? "No archived submissions" : "No submissions found"}</p>
                    <p className="text-xs mt-1">{showArchived ? "Archive a submission using the button under its tracking ID." : "Try resetting your status filter or search query."}</p>
                  </td>
                </tr>
              )}
              {paginated.map(s => {
                const open = expandedId === s.id;
                return (
                  <Fragment key={s.id}>
                    <tr
                      onClick={() => setExpandedId(open ? null : s.id)}
                      className={`cursor-pointer transition-all border-b border-slate-100 dark:border-slate-800/40 ${open ? "bg-slate-100/50 dark:bg-slate-800/30 text-slate-900 dark:text-white" : "hover:bg-slate-50/60 dark:hover:bg-slate-800/20 text-slate-800 dark:text-slate-200"}`}
                    >
                      <td className="py-4 px-4">
                        <p className="text-xs font-bold whitespace-nowrap">{s.project}</p>
                        <p className="text-[10px] text-slate-400 font-mono">{s.trackingNumber}</p>
                      </td>
                      <td className="py-4 px-4 text-xs font-bold whitespace-nowrap text-slate-600 dark:text-slate-300">{s.creator}</td>
                      <td className="py-4 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {s.categories[0]?.category ?? "—"}
                        {s.categories.length > 1 && <span className="text-[10px] text-accent ml-1">+{s.categories.length - 1}</span>}
                      </td>
                      <td className="py-4 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">{s.submitted}</td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${getStatusBgClass(s.submissionStatus, true)} ${getStatusColorClass(s.submissionStatus)}`}>
                          {getStatusIcon(s.submissionStatus, "w-3.5 h-3.5 shrink-0")}
                          {s.submissionStatus}
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${getStatusBgClass(s.selectionStatus, true)} ${getStatusColorClass(s.selectionStatus)}`}>
                          {getStatusIcon(s.selectionStatus, "w-3.5 h-3.5 shrink-0")}
                          {s.selectionStatus}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">${s.totalPaid}</td>
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <button onClick={e => { e.stopPropagation(); setExpandedId(open ? null : s.id); }} className="p-1 rounded-md transition-colors hover:bg-slate-100 dark:hover:bg-slate-800">
                          {open
                            ? <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" /></svg>
                            : <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                          }
                        </button>
                      </td>
                    </tr>
                    <AnimatePresence>
                      {open && (
                        <tr key={`${s.id}-detail`} className="border-b border-slate-100 dark:border-slate-800">
                          <td colSpan={8} className="p-0">
                            <ExpandedDetail s={s} onUpdate={updateSub} onPrizeAwarded={handlePrizeAwarded} onNavigate={onNavigate} onToggleArchive={handleToggleArchive} judgeOptions={["Unassigned", ...judgeOptions.map(j => j.name)]} />
                          </td>
                        </tr>
                      )}
                    </AnimatePresence>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filtered.length > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing <span className="font-bold text-slate-800 dark:text-slate-200">{(activePage - 1) * perPage + 1}</span> to{" "}
                <span className="font-bold text-slate-800 dark:text-slate-200">{Math.min(activePage * perPage, filtered.length)}</span> of{" "}
                <span className="font-bold text-slate-800 dark:text-slate-200">{filtered.length}</span> submissions
              </p>
              {/* Items per page */}
              <div className="relative shrink-0">
                <button
                  onClick={() => setPerPageOpen(o => !o)}
                  className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:border-primary/40 transition-colors"
                >
                  <span className="text-slate-400 font-medium">Show:</span>
                  <span className="text-accent">{perPage}</span>
                  <svg className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${perPageOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                </button>
                {perPageOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setPerPageOpen(false)} />
                    <div className="absolute left-0 bottom-full mb-1.5 w-28 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg p-1 z-40">
                      {[5, 10, 25, 50, 100].map(n => (
                        <button key={n} onClick={() => { setPerPage(n); setPage(1); setPerPageOpen(false); }}
                          className={`w-full text-left text-xs px-2.5 py-1.5 rounded-md font-semibold transition-colors ${perPage === n ? "bg-primary/10 text-accent font-bold" : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"}`}>
                          {n} items
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button disabled={activePage === 1} onClick={() => setPage(p => p - 1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setPage(p)}
                  className={`min-w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition-all ${activePage === p ? "bg-primary text-white shadow-md shadow-primary/15 font-black" : "border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"}`}>
                  {p}
                </button>
              ))}
              <button disabled={activePage === totalPages} onClick={() => setPage(p => p + 1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Export modal */}
      <AnimatePresence>
        {exportOpen && (
          <div onClick={() => setExportOpen(false)} className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onClick={e => e.stopPropagation()}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-xl shadow-2xl p-6 space-y-6"
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">Download Report</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Choose format and date range</p>
                </div>
                <button onClick={() => setExportOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>

              {/* Format tiles */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Format</p>
                <div className="grid grid-cols-3 gap-3">
                  {([
                    { key: "csv" as const, label: "CSV", ext: ".csv", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6M4 7h16M4 7a2 2 0 012-2h12a2 2 0 012 2M4 7l1 12a2 2 0 002 2h10a2 2 0 002-2L20 7" /></svg> },
                    { key: "excel" as const, label: "Excel", ext: ".xlsx", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18M10 3v18M14 3v18M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" /></svg> },
                    { key: "pdf" as const, label: "PDF", ext: ".pdf", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /><path strokeLinecap="round" strokeLinejoin="round" d="M9 13h6M9 17h4" /></svg> },
                  ]).map(f => (
                    <button key={f.key} onClick={() => setExportFormat(f.key)}
                      className={`flex flex-col items-center gap-2 py-4 rounded-lg border-2 transition-all ${exportFormat === f.key ? "border-primary bg-primary/5 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-primary/40"}`}>
                      {f.icon}
                      <span className="text-xs font-bold">{f.label}</span>
                      <span className="text-[10px] text-slate-400">{f.ext}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Date range */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Date Range</p>
                <div className="flex gap-2 flex-wrap">
                  {([
                    { key: "all" as const, label: "All Time" },
                    { key: "7d" as const, label: "7 Days" },
                    { key: "1m" as const, label: "1 Month" },
                    { key: "6m" as const, label: "6 Months" },
                    { key: "custom" as const, label: "Custom" },
                  ]).map(p => (
                    <button key={p.key} onClick={() => {
                      setExportPreset(p.key);
                      const now = new Date();
                      if (p.key === "7d") { const s = new Date(now); s.setDate(now.getDate() - 7); setExportFrom(s.toISOString().split("T")[0]); setExportTo(now.toISOString().split("T")[0]); }
                      else if (p.key === "1m") { const s = new Date(now); s.setMonth(now.getMonth() - 1); setExportFrom(s.toISOString().split("T")[0]); setExportTo(now.toISOString().split("T")[0]); }
                      else if (p.key === "6m") { const s = new Date(now); s.setMonth(now.getMonth() - 6); setExportFrom(s.toISOString().split("T")[0]); setExportTo(now.toISOString().split("T")[0]); }
                      else if (p.key === "all") { setExportFrom(""); setExportTo(""); }
                    }}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${exportPreset === p.key ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}>
                      {p.label}
                    </button>
                  ))}
                </div>
                {exportPreset !== "all" && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block mb-1">From</label>
                      <input type="text" value={exportFrom ? exportFrom.split("-").reverse().join("-") : ""} onChange={e => { const p = e.target.value.split("-").reverse().join("-"); setExportFrom(p); setExportPreset("custom"); }} placeholder="DD-MM-YYYY" maxLength={10}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 tabular-nums" />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block mb-1">To</label>
                      <input type="text" value={exportTo ? exportTo.split("-").reverse().join("-") : ""} onChange={e => { const p = e.target.value.split("-").reverse().join("-"); setExportTo(p); setExportPreset("custom"); }} placeholder="DD-MM-YYYY" maxLength={10}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 tabular-nums" />
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button onClick={() => setExportOpen(false)} className="flex-1 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">Cancel</button>
                <button onClick={() => setExportOpen(false)} className="flex-1 py-2.5 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  Export {exportFormat === "csv" ? ".csv" : exportFormat === "excel" ? ".xlsx" : ".pdf"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Withdraw-request confirm dialog — see docs/refund-system-plan.md §5.2 */}
      <AnimatePresence>
        {withdrawTarget && (
          <div onClick={() => !withdrawSubmitting && setWithdrawTarget(null)} className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onClick={e => e.stopPropagation()}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-xl shadow-2xl p-6 space-y-4"
            >
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">Withdraw Submission</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Withdrawing <span className="font-bold text-slate-700 dark:text-slate-200">{withdrawTarget.project}</span> requires a reason and admin approval —
                  it won&rsquo;t change anything for you or the creator until admin resolves it.
                </p>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">Reason (required)</label>
                <textarea
                  rows={3}
                  value={withdrawReason}
                  onChange={e => setWithdrawReason(e.target.value)}
                  placeholder="Why is this submission being withdrawn?"
                  className="w-full text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/20 resize-none"
                />
              </div>
              {withdrawError && <p className="text-xs text-red-500">{withdrawError}</p>}
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setWithdrawTarget(null)}
                  disabled={withdrawSubmitting}
                  className="text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2 bg-white dark:bg-slate-900 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmWithdraw}
                  disabled={withdrawSubmitting}
                  className="text-xs font-bold text-white bg-red-600 hover:bg-red-700 transition-colors rounded-lg px-5 py-2 shadow-sm disabled:opacity-60"
                >
                  {withdrawSubmitting ? "Submitting…" : "Are you sure? Submit Request"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
