"use client";

import { panelJson, usePanelRequest } from "@/hooks/usePanelRequest";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type SentAlert = { source: string; title: string; body: string; createdAt: string; recipients: number };
type UserOption = { id: string; name: string; email: string; role: string; hasOrganizerAccount: boolean };

const ROLE_FILTERS = [
  { value: "", label: "Any User" },
  { value: "creator", label: "Creators" },
  { value: "organizer", label: "Organizers" },
] as const;

const CHANNEL_OPTIONS = [
  { value: "both", label: "Inbox + Email" },
  { value: "inbox", label: "Inbox Only" },
  { value: "email", label: "Email Only" },
] as const;

// Which Notifications-panel toggle the recipient can use to opt out of this
// alert — see TOPICS in src/app/api/v1/admin/alerts/route.ts.
const TOPIC_OPTIONS = [
  { value: "system", label: "System Message", desc: "Gated by \"System Messages\" (creator) / \"System Message Update\" (organizer)." },
  { value: "marketing", label: "Organizer News & Tips / Marketing", desc: "Gated by each side's \"Marketing\" (Organizer News & Tips) toggle." },
  { value: "api_webhooks", label: "Webhooks Update", desc: "Gated by each side's \"Webhooks\" toggle." },
  { value: "featured_projects", label: "Featured Projects (organizers)", desc: "Gated by the organizer \"Featured Projects\" toggle. Write the mail yourself and send it to the organizers you choose." },
  { value: "now_submitting", label: "Now Submitting (organizers)", desc: "Gated by the organizer \"Now Submitting\" toggle. Write the mail yourself and send it to the organizers you choose." },
  { value: "articles", label: "Articles Update", desc: "Gated by the creator \"News Updates\" / organizer \"Articles Update\" toggle." },
  { value: "new_features", label: "New Features & Launches", desc: "Gated by the creator \"New Features & Launches\" toggle; organizers have no matching toggle, so it always sends to them." },
] as const;

export default function AdminDirectAlertPanel() {
  const [roleFilter, setRoleFilter] = useState<typeof ROLE_FILTERS[number]["value"]>("");
  const [userQuery, setUserQuery] = useState("");
  const [userResults, setUserResults] = useState<UserOption[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(null);

  const [channel, setChannel] = useState<typeof CHANNEL_OPTIONS[number]["value"]>("both");
  const [topic, setTopic] = useState<typeof TOPIC_OPTIONS[number]["value"]>("system");
  const [source, setSource] = useState("Platform Admin");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmCountdown, setConfirmCountdown] = useState(3);

  const [history, setHistory] = useState<SentAlert[] | null>(null);

  const { loading: loadingHistory, reload: loadHistory } = usePanelRequest("mount", async signal => {
    const json = await panelJson("/api/v1/admin/alerts", signal);
    if (signal.aborted) return;
    setHistory(json.data ?? []);
  }, () => setHistory([]));


  useEffect(() => {
    if (!showConfirm) return;
    const timer = setInterval(() => {
      setConfirmCountdown(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [showConfirm]);

  const searchUsers = async () => {
    if (!userQuery.trim()) return;
    setSearchingUsers(true);
    try {
      const roleParam = roleFilter ? `&role=${roleFilter}` : "";
      const res = await fetch(`/api/v1/admin/users?q=${encodeURIComponent(userQuery.trim())}${roleParam}`);
      const json = await res.json().catch(() => null);
      setUserResults((json?.data ?? []).slice(0, 8));
    } catch {
      setUserResults([]);
    } finally {
      setSearchingUsers(false);
    }
  };

  const send = async () => {
    setSending(true);
    setResult(null);
    try {
      const res = await fetch("/api/v1/admin/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience: "specific",
          userId: selectedUser?.id,
          source: source.trim() || "Platform Admin",
          title,
          body,
          link: link || undefined,
          channel,
          topic,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        const { emailsSent } = json.data;
        const parts: string[] = [];
        if (channel !== "email") parts.push("inbox alert delivered");
        if (channel !== "inbox") parts.push(`${emailsSent} email${emailsSent === 1 ? "" : "s"} delivered`);
        setResult({ ok: true, message: `Sent to ${selectedUser?.name} — ${parts.join(", ")}.` });
        setTitle(""); setBody(""); setLink(""); setSelectedUser(null); setUserQuery("");
        loadHistory();
      } else {
        setResult({ ok: false, message: json.error?.message ?? "Failed to send." });
      }
    } catch {
      setResult({ ok: false, message: "Failed to send." });
    } finally {
      setSending(false);
    }
  };

  const handleConfirmSend = async () => {
    setShowConfirm(false);
    await send();
  };

  const canSend = !!selectedUser && title.trim() && body.trim();
  const channelLabel = CHANNEL_OPTIONS.find(o => o.value === channel)?.label ?? channel;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Alerts &amp; Emails</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Search for any creator, organizer, or user and send them a direct inbox alert, email, or both.</p>
      </div>

      <div className="glass rounded-lg p-6 space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Find Recipient</label>
          {selectedUser ? (
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{selectedUser.name}</p>
                <p className="text-xs text-slate-500 truncate">{selectedUser.email}</p>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wide text-slate-400 shrink-0 mx-3">
                {selectedUser.hasOrganizerAccount ? "Organizer" : selectedUser.role}
              </span>
              <button type="button" onClick={() => setSelectedUser(null)} className="shrink-0 text-xs font-bold text-red-500 hover:underline">
                Remove
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-2 flex-wrap sm:flex-nowrap">
                <div className="flex gap-1.5 shrink-0">
                  {ROLE_FILTERS.map(rf => (
                    <button
                      key={rf.value}
                      type="button"
                      onClick={() => setRoleFilter(rf.value)}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-bold transition-all whitespace-nowrap ${roleFilter === rf.value ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40"}`}
                    >
                      {rf.label}
                    </button>
                  ))}
                </div>
                <input
                  className="flex-1 min-w-[160px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                  value={userQuery}
                  onChange={e => setUserQuery(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && searchUsers()}
                  placeholder="Search by name or email"
                />
                <button
                  type="button"
                  onClick={searchUsers}
                  disabled={searchingUsers}
                  className="shrink-0 px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 disabled:opacity-60"
                >
                  {searchingUsers ? "…" : "Search"}
                </button>
              </div>
              {userResults.length > 0 && (
                <div className="mt-2 rounded-lg border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 max-h-52 overflow-y-auto">
                  {userResults.map(u => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => { setSelectedUser(u); setUserResults([]); setUserQuery(""); }}
                      className="w-full flex items-center justify-between gap-3 text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <span className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{u.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
                      </span>
                      <span className="text-[10px] font-black uppercase tracking-wide text-slate-400 shrink-0">
                        {u.hasOrganizerAccount ? "Organizer" : u.role}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Send Via</label>
          <div className="grid grid-cols-3 gap-2">
            {CHANNEL_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setChannel(opt.value)}
                className={`px-3 py-2 rounded-lg border text-xs font-bold transition-all ${channel === opt.value ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40"}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Notification Topic</label>
          <select
            value={topic}
            onChange={e => setTopic(e.target.value as typeof topic)}
            className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          >
            {TOPIC_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <p className="text-[11px] text-slate-400 mt-1">{TOPIC_OPTIONS.find(o => o.value === topic)?.desc}</p>
        </div>

        {channel !== "email" && (
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">From / Role Name</label>
            <input
              type="text"
              value={source}
              onChange={e => setSource(e.target.value)}
              placeholder="e.g. Platform Admin, Support Team"
              maxLength={60}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
            />
            <p className="text-[11px] text-slate-400 mt-1">This is the bracketed name shown on the inbox alert, e.g. [{source.trim() || "Platform Admin"}].</p>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Title</label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. About your recent submission"
            className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Message</label>
          <textarea
            value={body}
            onChange={e => setBody(e.target.value)}
            rows={4}
            placeholder="Write the message…"
            className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all resize-y"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Link <span className="font-normal text-slate-400">(optional)</span></label>
          <input
            type="text"
            value={link}
            onChange={e => setLink(e.target.value)}
            placeholder="/creator-dashboard?section=submissions"
            className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          />
        </div>

        {result && (
          <p className={`text-xs font-bold ${result.ok ? "text-[#1cac78]" : "text-[#e22635]"}`}>{result.message}</p>
        )}

        <button
          onClick={() => { setConfirmCountdown(3); setShowConfirm(true); }}
          disabled={!canSend || sending}
          className="btn-red text-sm px-6 py-2.5 disabled:opacity-50"
        >
          {sending ? "Sending…" : "Send"}
        </button>
      </div>

      {showConfirm && selectedUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => setShowConfirm(false)} />
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0">
                <h2 className="text-base font-black text-slate-900 dark:text-white">Confirm Send</h2>
                <p className="text-xs text-slate-400 mt-0.5">Double-check the preview below — this will notify a real user.</p>
              </div>
              <button
                onClick={() => setShowConfirm(false)}
                className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-slate-500 dark:text-slate-400">To:</span>
                <span className="font-black px-2.5 py-1 rounded-full bg-primary/10 text-accent">{selectedUser.name} &lt;{selectedUser.email}&gt;</span>
                <span className="font-bold text-slate-500 dark:text-slate-400 ml-2">Via:</span>
                <span className="font-black px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">{channelLabel}</span>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-4">
                <div className="flex items-center gap-2 mb-2.5 pb-2.5 border-b border-dashed border-slate-200 dark:border-slate-700">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 text-accent flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wide text-slate-400">Preview</span>
                  {channel !== "email" && (
                    <span className="text-[10px] font-black uppercase tracking-wide text-accent ml-auto">[{source.trim() || "Platform Admin"}]</span>
                  )}
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white break-words">{title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 whitespace-pre-wrap break-words">{body}</p>
                {link && (
                  <p className="text-[11px] text-accent mt-2.5 break-all">{link}</p>
                )}
              </div>

              <p className="text-[11px] text-slate-400">
                This sends a real {channel === "both" ? "in-app notification and email" : channel === "inbox" ? "in-app notification" : "email"} to this user. This can&apos;t be undone.
              </p>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex gap-2">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSend}
                disabled={confirmCountdown > 0 || sending}
                className="flex-1 btn-red text-sm px-4 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? "Sending…" : confirmCountdown > 0 ? `Confirm & Send (${confirmCountdown})` : "Confirm & Send"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-3">Recently Sent</h2>
        {loadingHistory ? (
          <div className="glass rounded-lg p-6"><SkeletonList rows={3} /></div>
        ) : !history || history.length === 0 ? (
          <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">Nothing sent yet.</div>
        ) : (
          <div className="space-y-2">
            {history.map((h, i) => (
              <div key={i} className="glass rounded-lg p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-sm text-slate-800 dark:text-white">
                    <span className="text-accent uppercase text-[10px] font-black mr-1.5">[{h.source}]</span>
                    {h.title}
                  </p>
                  <span className="text-[10px] font-black text-accent bg-primary/10 px-2 py-0.5 rounded-full shrink-0">{h.recipients} recipient{h.recipients === 1 ? "" : "s"}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{h.body}</p>
                <p className="text-[10px] text-slate-400 mt-1.5">{new Date(h.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
