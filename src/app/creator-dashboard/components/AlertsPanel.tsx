"use client";

import { useState, useEffect } from "react";

type AlertSource = string;

type Alert = {
  id: string;
  from: AlertSource;
  title: string;
  text: string;
  date: string;
  read: boolean;
};

const DEFAULT_SOURCE_STYLE = {
  badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  dot: "bg-amber-500",
  icon: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  ),
};

const SOURCE_STYLES: Record<string, { badge: string; dot: string; icon: React.ReactNode }> = {
  "Super Admin": {
    badge: "bg-primary/10 text-accent",
    dot: "bg-primary",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  "Platform Admin": {
    badge: "bg-primary/10 text-accent",
    dot: "bg-primary",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
    ),
  },
  "Festival": {
    badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    dot: "bg-amber-500",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
      </svg>
    ),
  },
  "System": {
    badge: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
    dot: "bg-slate-400",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
};

export default function AlertsPanel({ audience }: { audience: "creator" | "organizer" }) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filter, setFilter] = useState<string>("All");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const endpoint = "/api/v1/notifications?audience=" + audience;

  useEffect(() => {
    let controller: AbortController | undefined;
    const load = () => {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      fetch(endpoint, { signal, cache: "no-store" })
        .then(async (res) => {
          if (!res.ok) throw new Error();
          const json = await res.json();
          if (!signal.aborted) {
            setAlerts(json.data ?? []);
            setError("");
          }
        })
        .catch(() => { if (!signal.aborted) setError("Could not load your inbox. Please retry."); })
        .finally(() => { if (!signal.aborted) setLoading(false); });
    };
    load();
    window.addEventListener("inboxUpdated", load);
    return () => {
      controller?.abort();
      window.removeEventListener("inboxUpdated", load);
    };
  }, [endpoint]);

  const unreadCount = alerts.filter(a => !a.read).length;
  const presentSources = Array.from(new Set(alerts.map(a => a.from))).sort((a, b) => a.localeCompare(b));
  const activeFilters = ["All", "Unread", ...presentSources];
  const selected = activeFilters.includes(filter) ? filter : "All";
  const filtered = alerts.filter(a => selected === "All" || (selected === "Unread" ? !a.read : a.from === selected));

  async function update(id?: string, read?: boolean) {
    if (saving) return;
    setSaving(true);
    try {
      const path = id ? "/api/v1/notifications/" + encodeURIComponent(id) : endpoint;
      const response = await fetch(path, read === undefined && id ? { method: "DELETE" } : {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { read } : { markAllRead: true }),
      });
      if (!response.ok) throw new Error();
      setAlerts(previous => {
        if (!id) return previous.map(a => ({ ...a, read: true }));
        if (read === undefined) return previous.filter(a => a.id !== id);
        return previous.map(a => a.id === id ? { ...a, read } : a);
      });
      setError("");
      window.dispatchEvent(new Event("inboxUpdated"));
    } catch {
      setError("The inbox change was not saved. Please retry.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6" aria-busy={saving || loading}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            My Inbox
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs font-black rounded-full px-2 py-0.5 leading-none">{unreadCount} new</span>
            )}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Announcements and updates from festivals, admins, and the platform.</p>
        </div>
        {unreadCount > 0 && (
          <button disabled={saving} onClick={() => update()} className="text-xs font-bold text-accent hover:underline shrink-0 mt-1">
            Mark all as read
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-red-700 dark:text-red-300">
          {error}
          <button type="button" className="font-semibold underline" onClick={() => window.dispatchEvent(new Event("inboxUpdated"))}>Refresh</button>
        </div>
      )}
      {/* Filters */}
      <div className="flex flex-wrap gap-1.5 pb-1">
        {activeFilters.map(f => (
          <button
            key={f}
            aria-pressed={selected === f} onClick={() => setFilter(f)}
            className={`text-xs font-bold px-4 py-2 rounded-lg border whitespace-nowrap transition-all shrink-0 ${selected === f ? "bg-primary text-white border-primary shadow" : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40"}`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Alerts list */}
      {loading ? <p role="status">Loading inbox…</p> : error && !alerts.length ? null : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </div>
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No alerts here</p>
          <p className="text-xs text-slate-400 mt-1">You&apos;re all caught up.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(a => {
            const s = SOURCE_STYLES[a.from] ?? DEFAULT_SOURCE_STYLE;
            return (
              <div
                key={a.id}
                className={`relative bg-white dark:bg-slate-900 border rounded-lg transition-all ${a.read ? "border-slate-100 dark:border-slate-800" : "border-primary/30 dark:border-primary/30 shadow-sm"}`}
              >
                {!a.read && <span className="absolute top-5 left-0 w-1 h-8 -ml-px rounded-r-full bg-primary" />}
                <div className="p-4 sm:p-5 flex gap-4 items-start">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.badge}`}>{s.icon}</div>
                  <div className="flex-1 min-w-0 wrap-anywhere">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${s.badge}`}>{a.from}</span>
                      {!a.read && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
                      <span className="text-[11px] text-slate-400 ml-auto">{a.date}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-800 dark:text-white">{a.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{a.text}</p>
                  </div>
                </div>

                {/* Actions, bottom-right corner */}
                <div className="flex flex-wrap justify-end items-center gap-4 px-5 sm:px-6 pb-3">
                  {!a.read ? (
                    <button disabled={saving} onClick={() => update(a.id, true)} className="min-h-10 text-xs font-bold text-accent hover:underline">
                      Mark as read
                    </button>
                  ) : (
                    <button disabled={saving} onClick={() => update(a.id, false)} className="min-h-10 text-xs font-bold text-accent hover:underline">
                      Mark as unread
                    </button>
                  )}
                  <button disabled={saving} onClick={() => update(a.id)} className="min-h-10 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-red-500 hover:underline">
                    Dismiss
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
