"use client";

import { useState } from "react";
import CoverLetterModal from "@/components/CoverLetterModal";
import SubmissionFormAnswersModal from "@/components/submissions/SubmissionFormAnswersModal";
import StudentIdModal from "@/components/submissions/StudentIdModal";
import type { SubmissionFormAnswerSnapshot } from "@/lib/submission-form-config";

export type SubmissionRow = {
  id: string;
  trackingNumber: string;
  project: { id: string; title: string; slug: string; coverImage: string | null; visibility: string; suspended: boolean };
  creator: { id: string; name: string; email: string };
  festival: { id: string; name: string; slug: string; organizerName: string };
  category: { id: string; name: string };
  submissionStatus: string;
  selectionStatus: string;
  statusNote: string;
  isStudentSubmission?: boolean;
  studentIdStatus?: string | null;
  judgeAssigned: string;
  categoryFees: { category: string; amount: number; note?: string }[];
  discountCode: string | null;
  discountAmount: number;
  totalPaid: number;
  currency: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  isArchived: boolean;
  downloadRequestStatus: string | null;
  coverLetter: string | null;
  submissionFormAnswers: SubmissionFormAnswerSnapshot[] | null;
  submittedAt: string;
  deadlineAt: string | null;
  updatedAt: string;
};

function IconArrowLeft() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  );
}

function IconExternal() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
    </svg>
  );
}

function money(n: number, currency = "USD") {
  const code = currency.match(/^[A-Za-z]{3}/)?.[0].toUpperCase() ?? "USD";
  try {
    return n.toLocaleString(undefined, { style: "currency", currency: code, maximumFractionDigits: 2 });
  } catch {
    return `${code} ${n.toFixed(2)}`;
  }
}

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function selectionBadgeClass(status: string) {
  if (status === "Selected" || status === "Winner" || status === "Award/Prize Winner") return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
  if (status === "Not Selected") return "bg-slate-400/10 text-slate-500";
  if (status === "Under Review") return "bg-amber-400/10 text-amber-600 dark:text-amber-400";
  return "bg-primary/10 text-accent"; // Finalist, Semi-Finalist, Quarter-Finalist, Nominee, Honourable Mention, Group Stage
}

export function submissionBadgeClass(status: string) {
  if (status === "In Consideration") return "bg-primary/10 text-accent";
  if (status === "Disqualified") return "bg-[#e22635]/10 text-[#e22635]";
  return "bg-slate-400/10 text-slate-500"; // Withdrawn
}

function projectStatusBadgeClass(visibility: string) {
  const v = visibility.toLowerCase();
  if (v === "public") return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
  if (v === "private") return "bg-slate-400/10 text-slate-500";
  return "bg-amber-400/10 text-amber-600 dark:text-amber-400"; // draft
}

export default function AdminSubmissionDetail({ submission: s, onBack }: { submission: SubmissionRow; onBack: () => void }) {
  const [showCoverLetter, setShowCoverLetter] = useState(false);
  const [showStudentId, setShowStudentId] = useState(false);
  const [showSubmissionForm, setShowSubmissionForm] = useState(false);
  return (
    <div className="space-y-6">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white">
        <IconArrowLeft /> Back to Submission Tracker
      </button>

      <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:justify-between">
        <div className="flex items-start gap-4 min-w-0">
          <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
            {s.project.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.project.coverImage} alt="" className="w-full h-full object-cover" />
            ) : null}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-black text-slate-900 dark:text-white truncate">{s.project.title}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Submitted to <span className="font-semibold text-slate-700 dark:text-slate-300">{s.festival.name}</span> · {s.category.name}
            </p>
            <p className="text-xs text-slate-400 mt-1">Tracking {s.trackingNumber} · Submitted {fmtDate(s.submittedAt)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a href={`/projects/${s.project.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
            <IconExternal /> View Project
          </a>
          <a href={`/festivals/${s.festival.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
            <IconExternal /> View Festival
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass rounded-lg p-3.5">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Submission Status</p>
          <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${submissionBadgeClass(s.submissionStatus)}`}>{s.submissionStatus}</span>
        </div>
        <div className="glass rounded-lg p-3.5">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Selection Status</p>
          <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${selectionBadgeClass(s.selectionStatus)}`}>{s.selectionStatus}</span>
        </div>
        <div className="glass rounded-lg p-3.5">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Project Status</p>
          <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${projectStatusBadgeClass(s.project.visibility)}`}>{s.project.visibility}</span>
          {s.project.suspended && <span className="ml-1.5 text-[11px] font-black px-2 py-0.5 rounded-full bg-[#e22635]/10 text-[#e22635]">Suspended</span>}
        </div>
        <div className="glass rounded-lg p-3.5">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Amount Paid</p>
          <p className="text-sm font-black text-slate-800 dark:text-white">{money(s.totalPaid, s.currency)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-500">Creator</h3>
          </div>
          <div className="p-4 space-y-1.5 text-sm">
            <p className="font-bold text-slate-800 dark:text-white">{s.creator.name}</p>
            <p className="text-slate-500 dark:text-slate-400">{s.creator.email}</p>
            {s.phone && <p className="text-slate-500 dark:text-slate-400">{s.phone}</p>}
            {(s.city || s.country) && <p className="text-slate-500 dark:text-slate-400">{[s.city, s.country].filter(Boolean).join(", ")}</p>}
            {s.address && <p className="text-slate-400 text-xs">{s.address}</p>}
            {s.coverLetter && (
              <button
                onClick={() => setShowCoverLetter(true)}
                className="inline-flex items-center gap-1.5 mt-1 text-xs font-bold text-accent hover:underline"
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
                className="inline-flex items-center gap-1.5 mt-1 text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline"
              >
                View Student ID{s.studentIdStatus ? ` (${s.studentIdStatus})` : ""}
              </button>
            )}
            {s.submissionFormAnswers && s.submissionFormAnswers.length > 0 && (
              <button
                onClick={() => setShowSubmissionForm(true)}
                className="inline-flex items-center gap-1.5 mt-1 text-xs font-bold text-accent hover:underline"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                View Submission Form
              </button>
            )}
          </div>
        </div>

        <div className="glass rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-500">Festival</h3>
          </div>
          <div className="p-4 space-y-1.5 text-sm">
            <p className="font-bold text-slate-800 dark:text-white">{s.festival.name}</p>
            <p className="text-slate-500 dark:text-slate-400">Organized by {s.festival.organizerName}</p>
            <p className="text-slate-400 text-xs">Deadline: {fmtDate(s.deadlineAt)}</p>
          </div>
        </div>

        <div className="glass rounded-lg overflow-hidden lg:col-span-2">
          <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-500">Fees & Payment</h3>
          </div>
          <div className="p-4 space-y-2 text-sm">
            {s.categoryFees.map((f, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">{f.category}{f.note ? ` — ${f.note}` : ""}</span>
                <span className="font-bold text-slate-800 dark:text-white">{money(f.amount, s.currency)}</span>
              </div>
            ))}
            {s.discountCode && (
              <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                <span>Coupon ({s.discountCode})</span>
                <span>-{money(s.discountAmount, s.currency)}</span>
              </div>
            )}
            <div className="flex items-center justify-between font-black border-t border-slate-100 dark:border-slate-800 pt-2 mt-1">
              <span className="text-slate-800 dark:text-white">Total Paid</span>
              <span className="text-slate-900 dark:text-white">{money(s.totalPaid, s.currency)}</span>
            </div>
          </div>
        </div>

        <div className="glass rounded-lg overflow-hidden lg:col-span-2">
          <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-500">Review</h3>
          </div>
          <div className="p-4 space-y-2 text-sm">
            <p><span className="text-slate-400">Judge assigned: </span><span className="text-slate-700 dark:text-slate-200 font-semibold">{s.judgeAssigned || "Unassigned"}</span></p>
            {s.statusNote && <p><span className="text-slate-400">Status note: </span><span className="text-slate-700 dark:text-slate-200">{s.statusNote}</span></p>}
            {s.downloadRequestStatus && <p><span className="text-slate-400">Download request: </span><span className="text-slate-700 dark:text-slate-200 font-semibold">{s.downloadRequestStatus}</span></p>}
            {s.isArchived && <p className="text-xs text-slate-400 italic">Archived by creator in their own dashboard.</p>}
            <p className="text-xs text-slate-400">Last updated {fmtDate(s.updatedAt)}</p>
          </div>
        </div>
      </div>

      {showStudentId && s.isStudentSubmission && (
        <StudentIdModal submissionId={s.id} title={`${s.project.title} — ${s.festival.name}`} role="admin" canReview={false} onClose={() => setShowStudentId(false)} />
      )}
      {showCoverLetter && s.coverLetter && (
        <CoverLetterModal title={`${s.project.title} — ${s.festival.name}`} coverLetter={s.coverLetter} onClose={() => setShowCoverLetter(false)} />
      )}
      {showSubmissionForm && s.submissionFormAnswers && (
        <SubmissionFormAnswersModal title={`${s.project.title} — ${s.festival.name}`} answers={s.submissionFormAnswers} onClose={() => setShowSubmissionForm(false)} />
      )}
    </div>
  );
}
