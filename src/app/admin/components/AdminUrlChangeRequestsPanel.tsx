"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { type Status, StatusTabs, QueueCard } from "./reviewQueueShared";

// Lets AdminDashboardClient's sidebar "URL Requests" badge refresh the moment
// a request is approved/rejected — mirrors VERIFICATIONS_UPDATED_EVENT.
export const URL_REQUESTS_UPDATED_EVENT = "urlChangeRequestsUpdated";

type UrlChangeKind = "festival-slug" | "creator-username" | "project-slug" | "ticket-url";

const KIND_CONFIG: Record<UrlChangeKind, { urlPrefix: string; empty: string }> = {
  "festival-slug": { urlPrefix: "boxofficezone.com/festivals/", empty: "No festival URL change requests here." },
  "creator-username": { urlPrefix: "boxofficezone.com/creators/", empty: "No profile URL change requests here." },
  "project-slug": { urlPrefix: "boxofficezone.com/projects/", empty: "No project URL change requests here." },
  "ticket-url": { urlPrefix: "boxofficezone.com/tickets/", empty: "No ticket URL change requests here." },
};

type UrlChangeRequestDTO = {
  id: string;
  status: Status;
  currentValue: string;
  requestedValue: string;
  submittedAt: string;
  reviewNote: string | null;
  subject: { name: string; email: string; avatar: string | null };
  entityLabel: string;
};

function UrlChangeQueue({ kind }: { kind: UrlChangeKind }) {
  const [items, setItems] = useState<UrlChangeRequestDTO[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | Status>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    fetch(`/api/v1/admin/url-change-requests/${kind}?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setItems(null);
          setLoadError(json?.error?.message ?? "Could not load URL change requests.");
          return;
        }
        setItems(json.data);
      })
      .catch(() => {
        setItems(null);
        setLoadError("Could not load URL change requests.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, statusFilter]);

  const review = async (id: string, status: "approved" | "rejected", reviewNote?: string) => {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/url-change-requests/${kind}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reviewNote: reviewNote || undefined }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setItems((prev) => prev?.map((i) => (i.id === id ? { ...i, status, reviewNote: reviewNote || null } : i)) ?? prev);
        window.dispatchEvent(new Event(URL_REQUESTS_UPDATED_EVENT));
      } else {
        setActionError(json?.error?.message ?? "Could not update URL change request.");
      }
    } catch {
      setActionError("Could not update URL change request.");
    } finally {
      setBusyId(null);
    }
  };

  const { urlPrefix, empty } = KIND_CONFIG[kind];

  return (
    <div className="space-y-4">
      <StatusTabs value={statusFilter} onChange={setStatusFilter} />
      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}
      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={4} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !items || items.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">{empty}</div>
      ) : (
        <div className="space-y-3">
          {items.map((i) => (
            <QueueCard
              key={i.id}
              avatar={i.subject.avatar}
              title={i.subject.name}
              subtitle={`${i.subject.email} · ${i.entityLabel}`}
              diff={{ prefix: urlPrefix, from: i.currentValue, to: i.requestedValue }}
              status={i.status}
              submittedAt={i.submittedAt}
              reviewNote={i.reviewNote}
              proofs={[]}
              busy={busyId === i.id}
              onApprove={() => review(i.id, "approved")}
              onReject={(note) => review(i.id, "rejected", note)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

type TopTab = "festival" | "creator";
type FestivalSubTab = "festival" | "ticket";
type CreatorSubTab = "profile" | "project";

export default function AdminUrlChangeRequestsPanel() {
  const [topTab, setTopTab] = useState<TopTab>("festival");
  const [festivalSubTab, setFestivalSubTab] = useState<FestivalSubTab>("festival");
  const [creatorSubTab, setCreatorSubTab] = useState<CreatorSubTab>("profile");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">URL Requests</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          The first URL change is free and instant for every festival, creator profile, and project — every change after that lands here for review.
        </p>
      </div>

      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
        {([
          { id: "festival" as const, label: "Festival Organizers" },
          { id: "creator" as const, label: "Creators" },
        ]).map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTopTab(t.id)}
            className={`px-5 py-2.5 text-sm font-bold transition-all whitespace-nowrap ${i > 0 ? "border-l border-slate-200 dark:border-slate-700" : ""} ${topTab === t.id
              ? "bg-primary text-white"
              : "bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {topTab === "festival" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {([
              { id: "festival" as const, label: "Festival URL" },
              { id: "ticket" as const, label: "Ticket URL" },
            ]).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFestivalSubTab(t.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-all ${festivalSubTab === t.id
                  ? "bg-primary/10 border-primary/40 text-accent"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {festivalSubTab === "festival" && <UrlChangeQueue kind="festival-slug" />}
          {festivalSubTab === "ticket" && <UrlChangeQueue kind="ticket-url" />}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {([
              { id: "profile" as const, label: "Profile URL" },
              { id: "project" as const, label: "Project URL" },
            ]).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setCreatorSubTab(t.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-all ${creatorSubTab === t.id
                  ? "bg-primary/10 border-primary/40 text-accent"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {creatorSubTab === "profile" && <UrlChangeQueue kind="creator-username" />}
          {creatorSubTab === "project" && <UrlChangeQueue kind="project-slug" />}
        </div>
      )}
    </div>
  );
}
