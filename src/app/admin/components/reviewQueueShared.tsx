"use client";

import { useState } from "react";
import { BLANK_AVATAR } from "@/lib/avatar";
import { dataUrlToBlobUrl } from "@/lib/support-tickets-client";

// Shared by every admin review-queue panel (AdminVerificationsPanel,
// AdminUrlChangeRequestsPanel) so approve/reject UX and status styling stay
// identical everywhere instead of drifting between copies.

export type Status = "pending" | "approved" | "rejected";

export const STATUS_FILTERS: { id: "" | Status; label: string }[] = [
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "", label: "All" },
];

export function StatusBadge({ status }: { status: Status }) {
  const styles =
    status === "approved"
      ? "bg-[#1cac78]/15 text-[#1cac78]"
      : status === "rejected"
        ? "bg-[#e22635]/15 text-[#e22635]"
        : "bg-amber-400/15 text-amber-600 dark:text-amber-400";
  return <span className={`text-[10px] font-black uppercase tracking-wide px-2.5 py-1 rounded-full shrink-0 ${styles}`}>{status}</span>;
}

export function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function StatusTabs({ value, onChange }: { value: "" | Status; onChange: (s: "" | Status) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
      {STATUS_FILTERS.map((f, i) => (
        <button
          key={f.id}
          type="button"
          onClick={() => onChange(f.id)}
          className={`px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap ${i > 0 ? "border-l border-slate-200 dark:border-slate-700" : ""} ${value === f.id
            ? "bg-primary text-white"
            : "bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

// Shared review card — every queue (creator/organizer identity, venue,
// accreditation, and now URL-change requests) renders through this so
// approve/reject UX is identical everywhere. `diff` is only used by the
// URL-change queues to show the old→new value being requested.
export function QueueCard({
  avatar,
  title,
  subtitle,
  meta,
  diff,
  status,
  submittedAt,
  reviewNote,
  proofs,
  extra,
  busy,
  onApprove,
  onReject,
}: {
  avatar?: string | null;
  title: string;
  subtitle: string;
  meta?: string;
  diff?: { prefix: string; from: string; to: string };
  status: Status;
  submittedAt: string | null;
  reviewNote: string | null;
  proofs: { label: string; url: string | null }[];
  extra?: React.ReactNode;
  busy: boolean;
  onApprove: () => void;
  onReject: (note: string) => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  return (
    <div className="glass rounded-xl p-5 space-y-3">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          {avatar !== undefined && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar || BLANK_AVATAR}
              alt=""
              className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-100 dark:border-slate-800"
              onError={(e) => { (e.target as HTMLImageElement).src = BLANK_AVATAR; }}
            />
          )}
          <div className="min-w-0">
            <p className="font-bold text-sm text-slate-800 dark:text-white truncate">{title}</p>
            <p className="text-xs text-slate-400 truncate">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <StatusBadge status={status} />
          <span className="text-[11px] text-slate-400">Submitted {formatDate(submittedAt)}</span>
        </div>
      </div>

      {meta && <p className="text-xs text-slate-500 dark:text-slate-400">{meta}</p>}

      {diff && (
        <div className="flex items-center gap-2 text-xs font-mono bg-slate-50 dark:bg-slate-800/50 rounded-lg px-2.5 py-1.5 flex-wrap">
          <span className="text-slate-400 line-through">{diff.prefix}{diff.from}</span>
          <span className="text-slate-400">&rarr;</span>
          <span className="font-bold text-accent">{diff.prefix}{diff.to}</span>
        </div>
      )}

      {proofs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {proofs.map((p, i) => p.url ? (
            <button
              key={i}
              type="button"
              onClick={() => {
                // Proof docs are stored as base64 data: URLs — Chrome/Firefox
                // block top-level navigation straight to a large data: URL (an
                // anti-phishing measure), so a plain href={dataUrl} silently
                // does nothing. Converting to a blob: URL first sidesteps that.
                const url = p.url!.startsWith("data:") ? dataUrlToBlobUrl(p.url!) : p.url!;
                window.open(url, "_blank", "noopener,noreferrer");
                if (url !== p.url) setTimeout(() => URL.revokeObjectURL(url), 60_000);
              }}
              className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-primary/30 text-accent hover:bg-primary/10 transition-all"
            >
              {p.label}
            </button>
          ) : (
            <span key={i} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400">{p.label} — none</span>
          ))}
        </div>
      )}

      {extra}

      {reviewNote && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded-lg px-2.5 py-1.5">
          <span className="font-bold">Review note:</span> {reviewNote}
        </p>
      )}

      {status === "pending" && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
          {rejecting ? (
            <div className="space-y-2">
              <input
                type="text"
                autoFocus
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Reason for rejection (shown to the submitter)"
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#e22635] focus:ring-1 focus:ring-[#e22635]/20"
              />
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => { setRejecting(false); setNote(""); }} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
                  Cancel
                </button>
                <button type="button" disabled={busy} onClick={() => onReject(note.trim())} className="text-[11px] font-bold px-3 py-1.5 rounded-lg bg-[#e22635] text-white hover:bg-[#e22635]/90 transition-all disabled:opacity-50">
                  Confirm Reject
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button type="button" disabled={busy} onClick={onApprove} className="text-[11px] font-bold px-3 py-1.5 rounded-lg bg-[#1cac78] text-white hover:bg-[#1cac78]/90 transition-all disabled:opacity-50">
                Approve
              </button>
              <button type="button" disabled={busy} onClick={() => setRejecting(true)} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10 transition-all disabled:opacity-50">
                Reject
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
