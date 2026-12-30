"use client";

import { useEffect, useState } from "react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { SkeletonList } from "./Skeleton";

type Status = "scheduled" | "running" | "ended" | "stopped";

type AnnouncementRow = {
  id: string;
  message: string;
  source: string;
  audience: "all" | "creators" | "organizers";
  link: string | null;
  startAt: string;
  endAt: string | null;
  disabled: boolean;
  status: Status;
  createdByName: string;
  createdAt: string;
};

const AUDIENCE_OPTIONS = [
  { value: "all", label: "Everyone" },
  { value: "creators", label: "All Creators" },
  { value: "organizers", label: "All Organizers" },
] as const;

type NotificationSettings = {
  systemNotificationsForCreators: boolean;
  systemNotificationsForOrganizers: boolean;
  festivalNotificationsForCreators: boolean;
  festivalNotificationsForOrganizers: boolean;
};

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${on ? "bg-[#1cac78]" : "bg-slate-300 dark:bg-slate-700"}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${on ? "translate-x-4" : ""}`} />
    </button>
  );
}

const STATUS_STYLES: Record<Status, string> = {
  scheduled: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  running: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  ended: "bg-slate-200 dark:bg-slate-700 text-slate-500",
  stopped: "bg-red-500/10 text-red-500",
};

// datetime-local inputs want "YYYY-MM-DDTHH:mm" in local time, no timezone suffix.
function toLocalInputValue(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminAlertsPanel() {
  const [audience, setAudience] = useState<typeof AUDIENCE_OPTIONS[number]["value"]>("all");
  const [source, setSource] = useState("Platform Admin");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [startAt, setStartAt] = useState(() => toLocalInputValue(new Date()));
  const [endAt, setEndAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const [announcements, setAnnouncements] = useState<AnnouncementRow[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const { loading, failed, reload: load } = usePanelRequest("mount", async signal => {
    const res = await fetch("/api/v1/admin/announcements", { signal });
    const json = await res.json().catch(() => null);
    if (signal.aborted) return;
    if (!res.ok || !json?.data) {
      setLoadError(json?.error?.message ?? "Could not load announcements.");
      throw new Error("Announcements load failed");
    }
    setLoadError("");
    setAnnouncements(json.data);
  }, () => setAnnouncements(null));


  const [notifSettings, setNotifSettings] = useState<NotificationSettings | null>(null);
  useEffect(() => {
    fetch("/api/v1/admin/notification-settings")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (ok && json?.data) setNotifSettings(json.data);
        else setNotifSettings(null);
      })
      .catch(() => setNotifSettings(null));
  }, []);

  const toggleNotifSetting = async (key: keyof NotificationSettings) => {
    if (!notifSettings) return;
    const prev = notifSettings;
    const next = { ...notifSettings, [key]: !notifSettings[key] };
    setActionError("");
    setNotifSettings(next);
    try {
      const res = await fetch("/api/v1/admin/notification-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: next[key] }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setNotifSettings(prev);
        setActionError(json?.error?.message ?? "Could not update notification setting.");
      }
    } catch {
      setNotifSettings(prev);
      setActionError("Could not update notification setting.");
    }
  };

  const canSave = message.trim() && startAt;

  const create = async () => {
    setSaving(true);
    setResult(null);
    try {
      const res = await fetch("/api/v1/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience,
          source: source.trim() || "Platform Admin",
          message: message.trim(),
          link: link || undefined,
          startAt: new Date(startAt).toISOString(),
          endAt: endAt ? new Date(endAt).toISOString() : null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setResult({ ok: true, message: "Announcement scheduled." });
        setMessage(""); setLink(""); setEndAt("");
        setStartAt(toLocalInputValue(new Date()));
        load();
      } else {
        setResult({ ok: false, message: json.error?.message ?? "Failed to schedule." });
      }
    } catch {
      setResult({ ok: false, message: "Failed to schedule." });
    } finally {
      setSaving(false);
    }
  };

  const stopNow = async (id: string) => {
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/announcements/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disabled: true }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not stop announcement.");
        return;
      }
      load();
    } catch {
      setActionError("Could not stop announcement.");
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this announcement? This cannot be undone.")) return;
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/announcements/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not delete announcement.");
        return;
      }
      load();
    } catch {
      setActionError("Could not delete announcement.");
    }
  };

  const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Announcement Sender</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Schedule a short running announcement banner for everyone, all creators, or all organizers.</p>
      </div>

      <div className="glass rounded-lg p-6 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">Automatic Notifications</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            These are generated automatically by the platform (submission confirmations, invites, results, downloads). Turn a category off to stop it being created for that audience — it doesn&apos;t affect the scheduled announcements above.
          </p>
        </div>
        {notifSettings && (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <div className="flex items-center justify-between gap-4 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">[SYSTEM] — for Creators</p>
              </div>
              <Toggle on={notifSettings.systemNotificationsForCreators} onClick={() => toggleNotifSetting("systemNotificationsForCreators")} />
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">[SYSTEM] — for Organizers</p>
              </div>
              <Toggle on={notifSettings.systemNotificationsForOrganizers} onClick={() => toggleNotifSetting("systemNotificationsForOrganizers")} />
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">[FESTIVAL] — for Creators</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Invites, submission status, results, and download-approval alerts sent to creators. Festival-category notifications are always creator-facing, so there&apos;s no organizer toggle for this one.</p>
              </div>
              <Toggle on={notifSettings.festivalNotificationsForCreators} onClick={() => toggleNotifSetting("festivalNotificationsForCreators")} />
            </div>
          </div>
        )}
      </div>

      <div className="glass rounded-lg p-6 space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Audience</label>
          <div className="grid grid-cols-3 gap-2">
            {AUDIENCE_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setAudience(opt.value)}
                className={`px-3 py-2 rounded-lg border text-xs font-bold transition-all ${audience === opt.value ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40"}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">From / Role Name</label>
          <input
            type="text"
            value={source}
            onChange={e => setSource(e.target.value)}
            placeholder="e.g. Platform Admin, Super Admin"
            maxLength={60}
            className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Message</label>
          <input
            type="text"
            value={message}
            onChange={e => setMessage(e.target.value)}
            maxLength={200}
            placeholder='e.g. "The Last Reel" has been invited to submit to Busan International Film Festival with a 10% discount.'
            className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          />
          <p className="text-[11px] text-slate-400 mt-1">This is the whole banner — one short line, no separate title. Shown as [{source.trim() || "Platform Admin"}]: {message.trim() || "your message"}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Starts</label>
            <input
              type="datetime-local"
              value={startAt}
              onChange={e => setStartAt(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Ends <span className="font-normal text-slate-400">(optional)</span></label>
            <input
              type="datetime-local"
              value={endAt}
              onChange={e => setEndAt(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
            />
            <p className="text-[11px] text-slate-400 mt-1">Leave empty to run until you stop it manually.</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Link <span className="font-normal text-slate-400">(optional)</span></label>
          <input
            type="text"
            value={link}
            onChange={e => setLink(e.target.value)}
            placeholder="/festivals/some-festival"
            className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          />
        </div>

        {result && (
          <p className={`text-xs font-bold ${result.ok ? "text-[#1cac78]" : "text-[#e22635]"}`}>{result.message}</p>
        )}

        <button
          onClick={create}
          disabled={!canSave || saving}
          className="btn-red text-sm px-6 py-2.5 disabled:opacity-50"
        >
          {saving ? "Scheduling…" : "Schedule Announcement"}
        </button>
      </div>

      <div>
        <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-3">Running Announcements</h2>
        {actionError && (
          <div className="mb-3 p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
            {actionError}
          </div>
        )}
        {loading ? (
          <div className="glass rounded-lg p-6"><SkeletonList rows={3} /></div>
        ) : failed || !announcements ? (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
            <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load announcements."}</p>
            <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
          </div>
        ) : announcements.length === 0 ? (
          <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No announcements yet.</div>
        ) : (
          <div className="space-y-2">
            {announcements.map(a => (
              <div key={a.id} className="glass rounded-lg p-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-800 dark:text-white">
                      <span className="text-accent uppercase text-[10px] font-black mr-1.5">[{a.source}]</span>
                      {a.message}
                    </p>
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-wide px-2 py-1 rounded-full shrink-0 ${STATUS_STYLES[a.status]}`}>
                    {a.status}
                  </span>
                </div>
                <div className="flex items-center gap-3 flex-wrap mt-3 text-[11px] text-slate-400">
                  <span className="font-bold uppercase tracking-wide">{a.audience === "all" ? "Everyone" : a.audience}</span>
                  <span>{fmt(a.startAt)} → {a.endAt ? fmt(a.endAt) : "no end"}</span>
                </div>
                <div className="flex justify-end gap-2 mt-3">
                  {(a.status === "running" || a.status === "scheduled") && (
                    <button onClick={() => stopNow(a.id)} className="text-[11px] font-bold text-amber-600 hover:underline">
                      Stop Now
                    </button>
                  )}
                  <button onClick={() => remove(a.id)} className="text-[11px] font-bold text-red-500 hover:underline">
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
