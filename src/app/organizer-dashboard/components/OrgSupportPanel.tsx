"use client";

import { useEffect, useState } from "react";
import { AttachmentGallery, AttachmentPicker, type PendingAttachment } from "@/components/support/SupportTicketShared";
import { ticketNumber, SUPPORT_TICKETS_UPDATED_EVENT, type SupportTicketDTO } from "@/lib/support-tickets-client";
import { SkeletonList } from "./Skeleton";

const CATEGORIES = ["Technical", "Billing", "Submissions", "Ticketing", "Festival", "Other"];

const STATUS_COLOR: Record<string, string> = {
  "Raised": "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  "In Progress": "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
  "Resolved": "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400",
};

const TICKET_STATUSES = ["All", "Raised", "In Progress", "Resolved"] as const;

const PRIORITY_COLOR: Record<string, string> = {
  "High": "text-red-600",
  "Medium": "text-amber-600",
  "Low": "text-slate-500",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("sv-SE", { hour12: false }).slice(0, 16);
}

export default function OrgSupportPanel() {
  const [activeTab, setActiveTab] = useState<"new" | "history">("new");
  const [form, setForm] = useState({ subject: "", category: "Technical", priority: "Medium", description: "" });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<SupportTicketDTO | null>(null);

  const [tickets, setTickets] = useState<SupportTicketDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replyAttachments, setReplyAttachments] = useState<PendingAttachment[]>([]);
  const [replying, setReplying] = useState(false);
  const [replyError, setReplyError] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof TICKET_STATUSES)[number]>("All");

  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);

  const loadTickets = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch("/api/v1/support/tickets?submitterType=organizer");
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load tickets.");
      setTickets(json.data.tickets);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load tickets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadTickets, 0);
    return () => clearTimeout(t);
     
  }, []);

  const selectedTicket = tickets.find(t => t.id === selectedTicketId) ?? null;
  const unreadCount = tickets.filter(t => t.unreadForRequester).length;

  const openTicket = async (id: string) => {
    setSelectedTicketId(id);
    setReplyError("");
    try {
      const res = await fetch(`/api/v1/support/tickets/${id}`);
      const json = await res.json();
      if (res.ok) {
        setTickets(prev => prev.map(t => t.id === id ? json.data.ticket : t));
        if (typeof window !== "undefined") window.dispatchEvent(new Event(SUPPORT_TICKETS_UPDATED_EVENT));
      }
    } catch {
      // ignore — the locally cached ticket still renders
    }
  };

  const handleSubmit = async () => {
    if (!form.subject || !form.description || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/v1/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: form.subject,
          category: form.category,
          priority: form.priority,
          description: form.description,
          submitterType: "organizer",
          attachments: attachments.map(a => ({ fileName: a.fileName, fileType: a.fileType, fileSize: a.fileSize, url: a.url })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to submit ticket.");
      setTickets(prev => [json.data.ticket, ...prev]);
      setSubmittedTicket(json.data.ticket);
      setSubmitted(true);
      setAttachments([]);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Failed to submit ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async () => {
    if (!replyText.trim() || !selectedTicket || replying) return;
    setReplying(true);
    setReplyError("");
    try {
      const res = await fetch(`/api/v1/support/tickets/${selectedTicket.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: replyText.trim(),
          attachments: replyAttachments.map(a => ({ fileName: a.fileName, fileType: a.fileType, fileSize: a.fileSize, url: a.url })),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Failed to send reply.");
      setTickets(prev => prev.map(t => t.id === selectedTicket.id ? json.data.ticket : t));
      setReplyText("");
      setReplyAttachments([]);
    } catch (e) {
      setReplyError(e instanceof Error ? e.message : "Failed to send reply.");
    } finally {
      setReplying(false);
    }
  };

  if (selectedTicket) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedTicketId(null)} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
            Back to tickets
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-bold text-accent">{ticketNumber(selectedTicket.seq)}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STATUS_COLOR[selectedTicket.status]}`}>{selectedTicket.status}</span>
                <span className={`text-[10px] font-bold ${PRIORITY_COLOR[selectedTicket.priority]}`}>{selectedTicket.priority}</span>
              </div>
              <h2 className="text-lg font-black text-slate-800 dark:text-white">{selectedTicket.subject}</h2>
              <p className="text-xs text-slate-400">{selectedTicket.category} · Opened {formatDate(selectedTicket.createdAt)}</p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {selectedTicket.messages.map((msg) => (
            <div key={msg.id} className={`flex gap-3 ${msg.senderType === "user" ? "flex-row-reverse" : ""}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[10px] font-black ${msg.senderType === "user" ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}>
                {msg.senderType === "user" ? "YOU" : "SUP"}
              </div>
              <div className={`max-w-[80%] space-y-1 ${msg.senderType === "user" ? "items-end" : ""}`}>
                <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${msg.senderType === "user" ? "bg-primary text-white rounded-tr-sm" : "bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-tl-sm"}`}>
                  {msg.body}
                  <AttachmentGallery attachments={msg.attachments} />
                </div>
                <p className={`text-[10px] text-slate-400 px-1 ${msg.senderType === "user" ? "text-right" : ""}`}>{formatDate(msg.createdAt)}</p>
              </div>
            </div>
          ))}

          {selectedTicket.status === "In Progress" && (
            <div className="flex items-center gap-3 px-4 py-3 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/30 rounded-xl">
              <svg className="w-4 h-4 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">Our support team is reviewing your ticket. Expected response within 24 hours.</p>
            </div>
          )}

          {selectedTicket.status === "Raised" && (
            <div className="flex items-center gap-3 px-4 py-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/30 rounded-xl">
              <svg className="w-4 h-4 text-amber-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path strokeLinecap="round" d="M12 8v4m0 4h.01" /></svg>
              <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">Ticket received. A support agent will respond within 24 hours.</p>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            {selectedTicket.status === "Resolved" ? "Reply to reopen ticket" : "Add a reply"}
          </h3>
          {selectedTicket.status === "Resolved" && (
            <p className="text-xs text-slate-400">Sending a reply will move this ticket back to <span className="font-semibold text-blue-500">In Progress</span>.</p>
          )}
          <textarea
            value={replyText}
            onChange={e => setReplyText(e.target.value)}
            rows={3}
            placeholder="Type your message..."
            className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <AttachmentPicker attachments={replyAttachments} onChange={setReplyAttachments} disabled={replying} />
          {replyError && (
            <p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-lg px-3 py-2">
              {replyError}
            </p>
          )}
          <div className="flex justify-end">
            <button
              onClick={handleReply}
              disabled={!replyText.trim() || replying}
              className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {replying ? "Sending…" : "Send Reply"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Support & Help</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Create a support ticket and track your requests. We respond within 24 hours.</p>
      </div>

      <div className="flex items-center gap-3 px-4 py-3 bg-primary/5 border border-primary/15 rounded-xl">
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
          <svg className="w-4 h-4 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300"><span className="font-bold text-accent">Support hours: Monday – Saturday, 10:00 a.m. – 6:00 p.m. (IST).</span> Email <a href="mailto:support@boxofficezone.com" className="font-semibold underline">support@boxofficezone.com</a> or open a ticket below.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <a href="/terms?tab=support" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-primary/50 transition-colors">
          Help Center / FAQs ↗
        </a>
        <a href="/help/project-media" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-primary/50 transition-colors">
          Video, Audio &amp; File Embed Guide ↗
        </a>
        <a href="/contact" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-primary/50 transition-colors">
          Public Contact Form ↗
        </a>
      </div>

      <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1 w-fit">
        {[{ key: "new", label: "New Ticket" }, { key: "history", label: "My Tickets" }].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key as "new" | "history")} className={`relative px-6 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === tab.key ? "bg-white dark:bg-slate-900 text-accent shadow-sm" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"}`}>
            {tab.label}
            {tab.key === "history" && unreadCount > 0 && (
              <span className="ml-1.5 bg-red-500 text-white text-[9px] w-4 h-4 rounded-full font-black inline-flex items-center justify-center leading-none align-middle">
                {unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeTab === "new" && (
        <>
          {submitted && submittedTicket ? (
            <div className="bg-white dark:bg-slate-900 border border-green-200 dark:border-green-800/40 rounded-2xl p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-green-50 dark:bg-green-900/20 flex items-center justify-center mx-auto">
                <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
              </div>
              <div>
                <p className="text-xl font-black text-slate-800 dark:text-white">Ticket Submitted!</p>
                <p className="text-sm text-slate-500 mt-1">Your ticket ID is <span className="font-mono font-bold text-accent">{ticketNumber(submittedTicket.seq)}</span></p>
                <p className="text-xs text-slate-400 mt-2">You&apos;ll receive a confirmation and a response within 24 hours.</p>
              </div>
              <div className="flex items-center justify-center gap-3">
                <button onClick={() => { setSubmitted(false); setForm({ subject: "", category: "Technical", priority: "Medium", description: "" }); }} className="px-6 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
                  Submit Another
                </button>
                <button onClick={() => { setSubmitted(false); setForm({ subject: "", category: "Technical", priority: "Medium", description: "" }); setActiveTab("history"); }} className="px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all">
                  View My Tickets
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 space-y-5">
              <h2 className="font-bold text-slate-800 dark:text-white">Create Support Ticket</h2>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Subject</label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={e => setForm(p => ({ ...p, subject: e.target.value }))}
                  placeholder="Brief description of your issue"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Category</label>
                  <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Priority</label>
                  <select value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value }))} className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                    {["Low", "Medium", "High"].map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Description</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  rows={5}
                  placeholder="Please describe your issue in detail. Include any error messages, steps to reproduce, and what you expected to happen."
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <AttachmentPicker attachments={attachments} onChange={setAttachments} disabled={submitting} />

              {submitError && <p className="text-xs text-red-500">{submitError}</p>}

              <button onClick={handleSubmit} disabled={!form.subject || !form.description || submitting} className="w-full py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                {submitting ? "Submitting…" : "Submit Ticket"}
              </button>
            </div>
          )}
        </>
      )}

      {activeTab === "history" && (
        <div className="space-y-4">
          {loading && <SkeletonList rows={3} />}
          {loadError && <p className="text-sm text-red-500 text-center py-4">{loadError}</p>}

          {!loading && !loadError && (
            <>
              <div className="flex items-center gap-2 flex-wrap">
                {TICKET_STATUSES.map(s => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-bold transition-all ${statusFilter === s
                      ? "bg-primary text-white border-primary shadow"
                      : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40"
                      }`}
                  >
                    {s}
                    {s !== "All" && (
                      <span className={`ml-1.5 ${statusFilter === s ? "text-white/80" : "text-slate-400"}`}>
                        {tickets.filter(t => t.status === s).length}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {tickets.filter(t => statusFilter === "All" || t.status === statusFilter).length === 0 && (
                <p className="text-sm text-slate-400 text-center py-10">No tickets with this status.</p>
              )}

              {tickets.filter(t => statusFilter === "All" || t.status === statusFilter).map(t => (
                <div key={t.id} className="relative bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 flex items-start justify-between gap-4">
                  {t.unreadForRequester && (
                    <span className="absolute top-3 right-3 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-white dark:border-slate-900" title="New activity" />
                  )}
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-accent">{ticketNumber(t.seq)}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STATUS_COLOR[t.status]}`}>{t.status}</span>
                      <span className={`text-[10px] font-bold ${PRIORITY_COLOR[t.priority]}`}>{t.priority}</span>
                    </div>
                    <p className="font-semibold text-slate-800 dark:text-white text-sm truncate">{t.subject}</p>
                    <p className="text-xs text-slate-400">{t.category} · {formatDate(t.createdAt).split(" ")[0]} · {t.messages.length} message{t.messages.length !== 1 ? "s" : ""}</p>
                  </div>
                  <button
                    onClick={() => openTicket(t.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all whitespace-nowrap shrink-0"
                  >
                    View Details
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
