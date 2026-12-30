"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type FestivalArchive = {
  id: string;
  name: string;
  editionLabel: string | null;
  totalSubmissions?: number;
  totalSelected?: number;
  totalSubmissionRevenue?: string;
  totalTicketOrders?: number;
  totalTicketsSold?: number;
  totalTicketRevenue?: string;
  totalDonationCount?: number;
  totalDonationAmount?: string;
  totalJudges?: number;
  currency?: string;
  backupSizeBytes?: number;
  canDownload?: boolean;
  festivalStartedAt: string | null;
  festivalEndedAt: string | null;
  archivedAt: string;
};

type ArchiveAccess = {
  canViewFestivals: boolean;
  canViewFinance: boolean;
  canDownload: boolean;
};

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function fmtMoney(value: string, currency: string) {
  const n = Number(value);
  return `${currency} ${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">{label}</p>
      <p className="text-sm font-bold text-slate-800 dark:text-white">{value}</p>
    </div>
  );
}

export default function OrgFestivalHistoryPanel() {
  const [archives, setArchives] = useState<FestivalArchive[] | null>(null);
  const [access, setAccess] = useState<ArchiveAccess>({ canViewFestivals: false, canViewFinance: false, canDownload: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/organizer/festivals/archives", { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) {
          if (controller.signal.aborted) return;
          setArchives(null);
          setAccess({ canViewFestivals: false, canViewFinance: false, canDownload: false });
          setError(
            r.status === 403
              ? "You don't have permission to view festival history in this workspace."
              : "Couldn't load festival history. Please try again.",
          );
          return;
        }
        const json = await r.json();
        if (controller.signal.aborted) return;
        setArchives(json.data ?? []);
        setAccess({
          canViewFestivals: !!json.access?.canViewFestivals,
          canViewFinance: !!json.access?.canViewFinance,
          canDownload: !!json.access?.canDownload,
        });
      })
      .catch((err) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setArchives(null);
        setError("Couldn't load festival history. Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-1">Festival History</h2>
        <p className="text-sm text-slate-400">
          {!loading && !error && !access.canDownload
            ? "Every past edition archived in this workspace. Full backup downloads are available to the workspace owner only."
            : "Every past edition you\u0027ve archived via \"Start New Festival\" — download the full backup of submissions, tickets, judges, donations, and results for any of them."}
        </p>
      </div>

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={3} /></div>
      ) : error ? (
        <div role="alert" className="glass rounded-lg p-6 text-center space-y-3">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              setAttempt((n) => n + 1);
            }}
            className="text-xs font-bold px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-primary/40 transition-colors"
          >
            Retry
          </button>
        </div>
      ) : !archives || archives.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center">
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">No archived editions yet</p>
          <p className="text-xs text-slate-400 mt-1">
            When you start a new festival from the Publish tab, the outgoing edition&apos;s data is backed up and shows up here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {archives.map((a) => {
            const showDownload = Boolean(a.canDownload && access.canDownload);
            const showFinance = access.canViewFinance && a.currency != null;
            const showFestivals = access.canViewFestivals;
            return (
              <div key={a.id} className="glass rounded-xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-white">{a.editionLabel || a.name}</p>
                    <p className="text-xs text-slate-400">
                      {a.festivalStartedAt || a.festivalEndedAt ? `${fmtDate(a.festivalStartedAt)} – ${fmtDate(a.festivalEndedAt)} · ` : ""}
                      Archived {fmtDate(a.archivedAt)}
                      {showDownload && a.backupSizeBytes != null ? ` · Backup ${fmtBytes(a.backupSizeBytes)}` : ""}
                    </p>
                  </div>
                  {showDownload ? (
                    <a
                      href={`/api/v1/organizer/festivals/archives/${a.id}/download`}
                      className="text-xs font-bold px-3.5 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all flex items-center gap-1.5 shrink-0"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                      Download Backup
                    </a>
                  ) : (
                    <span className="text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 shrink-0">
                      Backup download: owner only
                    </span>
                  )}
                </div>

                {(showFestivals || showFinance) && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {showFestivals && (
                      <>
                        <Stat label="Submissions" value={a.totalSubmissions ?? "—"} />
                        <Stat label="Selected" value={a.totalSelected ?? "—"} />
                        <Stat label="Ticket Orders" value={a.totalTicketOrders ?? "—"} />
                        <Stat label="Tickets Sold" value={a.totalTicketsSold ?? "—"} />
                      </>
                    )}
                    {showFinance && (
                      <>
                        <Stat label="Ticket Revenue" value={a.totalTicketRevenue != null ? fmtMoney(a.totalTicketRevenue, a.currency!) : "—"} />
                        <Stat label="Submission Revenue" value={a.totalSubmissionRevenue != null ? fmtMoney(a.totalSubmissionRevenue, a.currency!) : "—"} />
                        <Stat label="Donations" value={`${a.totalDonationCount ?? 0} · ${a.totalDonationAmount != null ? fmtMoney(a.totalDonationAmount, a.currency!) : "—"}`} />
                      </>
                    )}
                    {showFestivals && <Stat label="Judges" value={a.totalJudges ?? "—"} />}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
