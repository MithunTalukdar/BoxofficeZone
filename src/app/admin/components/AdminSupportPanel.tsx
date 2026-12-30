"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { AttachmentGallery, AttachmentPicker, type PendingAttachment } from "@/components/support/SupportTicketShared";
import { ticketNumber, SUPPORT_TICKETS_UPDATED_EVENT, type SupportTicketDTO } from "@/lib/support-tickets-client";

type RequesterInfo = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  creatorProfile: { username: string } | null;
  organizerProfile: { orgName: string | null } | null;
};

type TicketRow = {
  id: string;
  seq: number;
  subject: string;
  category: string;
  priority: string;
  status: string;
  submitterType: "creator" | "organizer" | string;
  unreadForAdmin: boolean;
  createdAt: string;
  updatedAt: string;
  requester: RequesterInfo;
  _count: { messages: number };
};

type TicketDetail = SupportTicketDTO & { requester: RequesterInfo };

const STATUS_OPTIONS = ["Raised", "In Progress", "Resolved"] as const;
const SUBMITTER_TABS = [
  { key: "creator", label: "Creator" },
  { key: "organizer", label: "Festival Organizer" },
] as const;

const STATUS_COLOR: Record<string, string> = {
  Raised: "bg-amber-400/10 text-amber-600 dark:text-amber-400",
  "In Progress": "bg-primary/10 text-accent",
  Resolved: "bg-[#1cac78]/10 text-[#1cac78]",
};

const PRIORITY_COLOR: Record<string, string> = {
  High: "text-red-600",
  Medium: "text-amber-600",
  Low: "text-slate-500",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("sv-SE", { hour12: false }).slice(0, 16);
}

export default function AdminSupportPanel() {
  const [submitterType, setSubmitterType] = useState<(typeof SUBMITTER_TABS)[number]["key"]>("creator");
  const [tickets, setTickets] = useState<TicketRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | (typeof STATUS_OPTIONS)[number]>("");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [statusBusy, setStatusBusy] = useState(false);

  const [replyText, setReplyText] = useState("");
  const [replyAttachments, setReplyAttachments] = useState<PendingAttachment[]>([]);
  const [replying, setReplying] = useState(false);

  const [unreadCounts, setUnreadCounts] = useState({ creator: 0, organizer: 0 });

  const loadUnreadCounts = () => {
    fetch("/api/v1/admin/support/unread-count")
      .then(r => r.json())
      .then(json => setUnreadCounts({ creator: json.data?.creator ?? 0, organizer: json.data?.organizer ?? 0 }))
      .catch(() => {});
  };

  useEffect(() => {
    loadUnreadCounts();
    window.addEventListener(SUPPORT_TICKETS_UPDATED_EVENT, loadUnreadCounts);
    return () => window.removeEventListener(SUPPORT_TICKETS_UPDATED_EVENT, loadUnreadCounts);
  }, []);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    params.set("submitterType", submitterType);
    if (query.trim()) params.set("q", query.trim());
    if (statusFilter) params.set("status", statusFilter);
    fetch(`/api/v1/admin/support?${params.toString()}`)
      .then(r => r.json().catch(() => null).then(json => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setTickets(null);
          setLoadError(json?.error?.message ?? "Could not load support tickets.");
          return;
        }
        setTickets(json.data.tickets ?? []);
      })
      .catch(() => {
        setTickets(null);
        setLoadError("Could not load support tickets.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, statusFilter, submitterType]);

  const openTicket = async (id: string) => {
    setSelectedId(id);
    setDetailLoading(true);
    setDetailError("");
    setActionError("");
    setDetail(null);
    try {
      const res = await fetch(`/api/v1/admin/support/${id}`);
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data?.ticket) {
        setDetail(json.data.ticket);
        setTickets(prev => prev?.map(t => t.id === id ? { ...t, unreadForAdmin: false } : t) ?? prev);
        window.dispatchEvent(new Event(SUPPORT_TICKETS_UPDATED_EVENT));
      } else {
        setDetailError(json?.error?.message ?? "Could not load ticket details.");
      }
    } catch {
      setDetailError("Could not load ticket details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const patchStatus = async (status: (typeof STATUS_OPTIONS)[number]) => {
    if (!detail || statusBusy) return;
    setStatusBusy(true);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/support/${detail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setDetail(prev => prev ? { ...prev, status } : prev);
        setTickets(prev => prev?.map(t => t.id === detail.id ? { ...t, status } : t) ?? prev);
      } else {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not update ticket status.");
      }
    } catch {
      setActionError("Could not update ticket status.");
    } finally {
      setStatusBusy(false);
    }
  };

  const sendReply = async () => {
    if (!detail || !replyText.trim() || replying) return;
    setReplying(true);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/support/${detail.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: replyText.trim(),
          attachments: replyAttachments.map(a => ({ fileName: a.fileName, fileType: a.fileType, fileSize: a.fileSize, url: a.url })),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Failed to send reply.");
      setDetail(prev => prev ? { ...prev, ...json.data.ticket } : prev);
      setTickets(prev => prev?.map(t => t.id === detail.id ? { ...t, status: "In Progress", _count: { messages: t._count.messages + 1 } } : t) ?? prev);
      setReplyText("");
      setReplyAttachments([]);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Failed to send reply.");
    } finally {
      setReplying(false);
    }
  };

  if (selectedId) {
    const requesterName = detail?.requester.name ?? "…";
    const requesterHandle = detail?.requester.organizerProfile?.orgName ?? (detail?.requester.creatorProfile?.username ? `@${detail.requester.creatorProfile.username}` : null);

    return (
      <div className="space-y-6">
        <button onClick={() => { setSelectedId(null); setDetail(null); setDetailError(""); setActionError(""); }} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          Back to tickets
        </button>

        {actionError && (
          <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
            {actionError}
          </div>
        )}

        {detailLoading ? (
          <div className="glass rounded-lg p-6"><SkeletonList rows={4} /></div>
        ) : detailError || !detail ? (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
            <p className="text-xs text-red-600 dark:text-red-400">{detailError || "Could not load ticket details."}</p>
            <button type="button" onClick={() => openTicket(selectedId)} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
          </div>
        ) : (
          <>
            <div className="glass rounded-2xl p-6 space-y-3">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-accent">{ticketNumber(detail.seq)}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STATUS_COLOR[detail.status] ?? "bg-slate-400/10 text-slate-500"}`}>{detail.status}</span>
                    <span className={`text-[10px] font-bold ${PRIORITY_COLOR[detail.priority]}`}>{detail.priority}</span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full capitalize bg-slate-400/10 text-slate-500">{detail.submitterType}</span>
                  </div>
                  <h2 className="text-lg font-black text-slate-800 dark:text-white">{detail.subject}</h2>
                  <p className="text-xs text-slate-400">{detail.category} · Opened {formatDateTime(detail.createdAt)}</p>
                </div>
                <select
                  value={detail.status}
                  disabled={statusBusy}
                  onChange={e => patchStatus(e.target.value as (typeof STATUS_OPTIONS)[number])}
                  className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold"
                >
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="flex items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                {detail.requester.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={detail.requester.image} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-400 shrink-0">
                    {requesterName[0]?.toUpperCase() ?? "?"}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{requesterName} {requesterHandle && <span className="font-normal text-slate-400">· {requesterHandle}</span>}</p>
                  <p className="text-[11px] text-slate-400 truncate">{detail.requester.email}{detail.requester.phone ? ` · ${detail.requester.phone}` : ""}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {detail.messages.map(msg => (
                <div key={msg.id} className={`flex gap-3 ${msg.senderType === "admin" ? "flex-row-reverse" : ""}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[10px] font-black ${msg.senderType === "admin" ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}>
                    {msg.senderType === "admin" ? "SUP" : "USR"}
                  </div>
                  <div className={`max-w-[80%] space-y-1 ${msg.senderType === "admin" ? "items-end" : ""}`}>
                    <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${msg.senderType === "admin" ? "bg-primary text-white rounded-tr-sm" : "glass text-slate-700 dark:text-slate-300 rounded-tl-sm"}`}>
                      {msg.body}
                      <AttachmentGallery attachments={msg.attachments} />
                    </div>
                    <p className={`text-[10px] text-slate-400 px-1 ${msg.senderType === "admin" ? "text-right" : ""}`}>{formatDateTime(msg.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="glass rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">Reply as Support</h3>
              <textarea
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                rows={3}
                placeholder="Type your reply..."
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <AttachmentPicker attachments={replyAttachments} onChange={setReplyAttachments} disabled={replying} />
              <div className="flex justify-end">
                <button
                  onClick={sendReply}
                  disabled={!replyText.trim() || replying}
                  className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {replying ? "Sending…" : "Send Reply"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Support & Help</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Support tickets raised from the Creator and Festival Organizer dashboards.</p>
      </div>

      <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1 w-fit">
        {SUBMITTER_TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setSubmitterType(tab.key)}
            className={`relative px-6 py-2 rounded-lg text-xs font-bold transition-all ${submitterType === tab.key ? "bg-white dark:bg-slate-900 text-accent shadow-sm" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"}`}
          >
            {tab.label}
            {unreadCounts[tab.key] > 0 && (
              <span className="ml-1.5 bg-red-500 text-white text-[9px] w-4 h-4 rounded-full font-black inline-flex items-center justify-center leading-none align-middle">
                {unreadCounts[tab.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {tickets && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Total Tickets</p>
            <p className="text-xl font-black text-slate-800 dark:text-white">{tickets.length}</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Raised</p>
            <p className="text-xl font-black text-amber-500">{tickets.filter(t => t.status === "Raised").length}</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">In Progress</p>
            <p className="text-xl font-black text-accent">{tickets.filter(t => t.status === "In Progress").length}</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Resolved</p>
            <p className="text-xl font-black text-[#1cac78]">{tickets.filter(t => t.status === "Resolved").length}</p>
          </div>
        </div>
      )}

      <div className="glass rounded-lg p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search by name, email, subject, or category…"
          className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value as "" | (typeof STATUS_OPTIONS)[number])}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={5} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !tickets || tickets.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No support tickets found.</div>
      ) : (
        <div className="glass rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left">
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Requester</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Ticket</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Category</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Priority</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map(t => {
                  const orgName = t.requester.organizerProfile?.orgName;
                  const username = t.requester.creatorProfile?.username;
                  return (
                    <tr key={t.id} className="border-b border-slate-50 dark:border-slate-800/60 last:border-0">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {t.unreadForAdmin && (
                            <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" title="Unread" />
                          )}
                          {t.requester.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={t.requester.image} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-400 shrink-0">
                              {t.requester.name?.[0]?.toUpperCase() ?? "?"}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 dark:text-white truncate">{t.requester.name}</p>
                            <p className="text-xs text-slate-400 truncate">{t.requester.email}</p>
                            {(orgName || username) && (
                              <p className="text-[10px] text-slate-400 truncate">{orgName ?? `@${username}`}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-bold text-accent">{ticketNumber(t.seq)}</p>
                        <p className="text-slate-600 dark:text-slate-300 truncate max-w-[220px]">{t.subject}</p>
                        <p className="text-[10px] text-slate-400">{t._count.messages} message{t._count.messages !== 1 ? "s" : ""}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{t.category}</td>
                      <td className={`px-4 py-3 font-bold ${PRIORITY_COLOR[t.priority] ?? "text-slate-500"}`}>{t.priority}</td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(t.createdAt)}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${STATUS_COLOR[t.status] ?? "bg-slate-400/10 text-slate-500"}`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => openTicket(t.id)}
                          className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40 hover:text-accent hover:bg-slate-50 dark:hover:bg-slate-800 transition-all whitespace-nowrap"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
