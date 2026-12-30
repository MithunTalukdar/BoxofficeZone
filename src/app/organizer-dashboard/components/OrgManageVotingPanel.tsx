"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type SubmissionRow = {
  id: string;
  project: string;
  projectImage: string | null;
  projectType: string | null;
  category: string;
  creator: string;
  votes: number;
};

type VotingData = {
  festival: { id: string; slug: string; name: string; votingStartAt: string | null; votingEndAt: string | null; showVoting: boolean } | null;
  submissions: SubmissionRow[];
  totalVotes: number;
  totalTickets: number;
  canManage?: boolean;
};

function toInputValue(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function OrgManageVotingPanel({ canManage: canManageProp = true }: { canManage?: boolean }) {
  const [data, setData] = useState<VotingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [startInput, setStartInput] = useState("");
  const [endInput, setEndInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [togglingVisibility, setTogglingVisibility] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/organizer/voting", { signal: controller.signal })
      .then(async (r) => {
        const json = await r.json().catch(() => null);
        if (controller.signal.aborted) return;
        if (!r.ok) {
          setData(null);
          setLoadError(
            json?.error?.code === "PRO_REQUIRED"
              ? "Audience voting requires an active Pro or Premium plan for this workspace."
              : r.status === 403
                ? "You don't have permission to view voting in this workspace."
                : "Couldn't load voting settings. Please try again.",
          );
          return;
        }
        const d: VotingData | undefined = json?.data;
        if (!d) {
          setData(null);
          setLoadError("Couldn't load voting settings. Please try again.");
          return;
        }
        setLoadError(null);
        setData(d);
        setStartInput(toInputValue(d.festival?.votingStartAt ?? null));
        setEndInput(toInputValue(d.festival?.votingEndAt ?? null));
      })
      .catch((err) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setData(null);
        setLoadError("Couldn't load voting settings. Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  const canManage = canManageProp && (data?.canManage ?? true);

  const saveWindow = async () => {
    if (!canManage) return;
    setSaving(true);
    setSaveError("");
    try {
      const res = await fetch("/api/v1/organizer/voting", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          votingStartAt: startInput ? new Date(startInput).toISOString() : null,
          votingEndAt: endInput ? new Date(endInput).toISOString() : null,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setData((prev) => (prev && prev.festival ? { ...prev, festival: { ...prev.festival, ...json?.data } } : prev));
      } else {
        setSaveError(json?.error?.message ?? "Couldn't save the voting window.");
      }
    } catch {
      setSaveError("Couldn't save the voting window.");
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async () => {
    if (!data?.festival || !canManage) return;
    const next = !data.festival.showVoting;
    setTogglingVisibility(true);
    setSaveError("");
    setData((prev) => (prev && prev.festival ? { ...prev, festival: { ...prev.festival, showVoting: next } } : prev));
    try {
      const res = await fetch("/api/v1/organizer/voting", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ showVoting: next }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setData((prev) => (prev && prev.festival ? { ...prev, festival: { ...prev.festival, showVoting: !next } } : prev));
        setSaveError(json?.error?.message ?? "Couldn't update voting visibility.");
      }
    } catch {
      setData((prev) => (prev && prev.festival ? { ...prev, festival: { ...prev.festival, showVoting: !next } } : prev));
      setSaveError("Couldn't update voting visibility.");
    } finally {
      setTogglingVisibility(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-lg p-6">
          <SkeletonList rows={4} />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <div role="alert" className="glass rounded-lg p-10 text-center space-y-3">
          <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Manage Voting</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              setAttempt((n) => n + 1);
            }}
            className="btn-ghost text-xs px-4 py-2 border"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data?.festival) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-lg p-10 text-center">
          <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-2">Manage Voting</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">Create a festival first to set up audience voting.</p>
        </div>
      </div>
    );
  }

  const { festival, submissions, totalVotes, totalTickets } = data;
  const now = new Date();
  const startsAt = festival.votingStartAt ? new Date(festival.votingStartAt) : null;
  const endsAt = festival.votingEndAt ? new Date(festival.votingEndAt) : null;
  const status: "Not Scheduled" | "Not Started" | "Open" | "Closed" =
    !startsAt ? "Not Scheduled" : now < startsAt ? "Not Started" : endsAt && now > endsAt ? "Closed" : "Open";

  const statusStyles: Record<typeof status, string> = {
    "Not Scheduled": "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700",
    "Not Started": "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
    Open: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
    Closed: "bg-red/10 text-red border-red/20",
  };

  const participationPct = totalTickets > 0 ? Math.round((totalVotes / totalTickets) * 100) : 0;
  const votingLink = (ticketId: string) => (typeof window !== "undefined" ? `${window.location.origin}/festivals/${festival.slug}/vote/${ticketId}` : "");

  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-1">Manage Voting</h2>
            <p className="text-sm text-slate-400">Set the voting window and track how ticket holders are voting for submitted projects.</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleVisibility}
              disabled={!canManage || togglingVisibility}
              title={!canManage ? "Read-only access" : festival.showVoting ? "Visible on the festival page — click to hide" : "Hidden from the festival page — click to show"}
              className="flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {festival.showVoting ? "Shown on Festival Page" : "Hidden from Festival Page"}
              </span>
              <span className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ${festival.showVoting ? "bg-primary" : "bg-slate-200 dark:bg-slate-700"}`}>
                <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${festival.showVoting ? "translate-x-4" : "translate-x-0"}`} />
              </span>
            </button>
            <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold border ${statusStyles[status]}`}>{status}</span>
          </div>
        </div>

        {!canManage && (
          <p className="mb-4 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
            Read-only access — only members with Judges manage permission can change voting settings.
          </p>
        )}

        <div className="mb-6 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Voting Window</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Opens</label>
              <input
                type="datetime-local"
                value={startInput}
                disabled={!canManage}
                onChange={(e) => setStartInput(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Closes</label>
              <input
                type="datetime-local"
                value={endInput}
                disabled={!canManage}
                onChange={(e) => setEndInput(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>
          </div>
          {saveError && <p className="text-[11px] text-red-500">{saveError}</p>}
          <button onClick={saveWindow} disabled={!canManage || saving} className="btn-red text-xs px-5 py-2.5 font-black disabled:opacity-60 disabled:cursor-not-allowed">
            {saving ? "Saving…" : "Save Voting Window"}
          </button>
          <p className="text-[10px] text-slate-400">
            Ticket holders vote via <span className="font-mono">/festivals/{festival.slug}/vote/&lt;booking ref&gt;</span> — e.g.{" "}
            {votingLink("BZ7K3PQX") || `/festivals/${festival.slug}/vote/BZ7K3PQX`}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Submitted Projects", value: submissions.length },
            { label: "Total Votes", value: totalVotes },
            { label: "Confirmed Tickets", value: totalTickets },
            { label: "Participation", value: `${participationPct}%` },
          ].map((s) => (
            <div key={s.label} className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-center">
              <span className="text-2xl font-black text-accent">{s.value}</span>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-350 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {startsAt && (
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
            Opens {formatDateTime(startsAt.toISOString())}
            {endsAt ? ` · Closes ${formatDateTime(endsAt.toISOString())}` : ""}
          </p>
        )}
      </div>

      <div className="glass rounded-lg p-6">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Leaderboard (Votes)</h3>
        <div className="space-y-2.5">
          {submissions.map((s, i) => (
            <div key={s.id} className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 dark:border-slate-800/60">
              <span className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black bg-red/10 text-red border border-red/20 shrink-0">
                {i + 1}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{s.project}</p>
                <p className="text-[11px] text-slate-400 truncate">
                  {s.category}
                  {s.projectType ? ` · ${s.projectType}` : ""} &bull; By {s.creator}
                </p>
              </div>
              <span className="text-sm font-black text-accent shrink-0">
                {s.votes} vote{s.votes === 1 ? "" : "s"}
              </span>
            </div>
          ))}

          {submissions.length === 0 && (
            <div className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-400">No submitted projects yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
