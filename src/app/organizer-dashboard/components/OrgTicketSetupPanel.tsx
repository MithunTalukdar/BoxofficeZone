"use client";

import { useState, useEffect, useCallback } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Mail,
  Save,
  Search,
  Send,
  Sparkles,
  Ticket,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { InlineLoadingBar, PanelLoadingState } from "@/components/dashboard/WorkspaceAccessLoader";
import { EmailPreview } from "./EmailPreviewParts";
import { EmailKpiGrid, EmailViewSwitch, RichEmailEditor } from "./shared/RichEmailEditor";
import { EMAIL_REASON } from "@/lib/email-policy";
import { TICKET_EMAIL_VARIABLES, type TicketEmailStatus } from "@/lib/ticket-email-defaults";
import AddAttendeeModal, { type AddAttendeeValues, type TicketTypeOption } from "./attendees/AddAttendeeModal";
import type { Attendee } from "./attendees/types";
import { printInvoice } from "./attendees/invoice";
import { formatDate, formatTime, type TicketDateGroup, type VenueOption } from "@/lib/ticket-mapper";

/* ── Types ──────────────────────────────────────────────── */
interface EmailTemplate {
  status: TicketEmailStatus;
  subject: string;
  bodyHtml: string;
  autoSend: boolean;
}

interface TicketTypeGroup {
  id: string;
  name: string;
  recipients: { id: string; name: string; email: string }[];
}

interface SentEmailLogRow {
  id: string;
  groupKey: string;
  groupLabel: string;
  subject: string;
  toLabel: string;
  recipientCount: number;
  failedCount: number;
  createdAt: string;
}

type Tab = "email-setup" | "custom-email" | "invite";

const STATUS_PILL: Record<string, string> = {
  Confirmation: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  Refunded: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/25",
  "Partially Refunded": "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25",
  Cancelled: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25",
};

const ATTENDEE_STATUS_PILL: Record<string, string> = {
  Confirmed: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  Refunded: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  "Partially Refunded": "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  Cancelled: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
};

const STATUS_DESC: Record<string, string> = {
  Confirmation: "Sent right after ticket purchase",
  Refunded: "Sent on full refund",
  "Partially Refunded": "Sent on partial refund",
  Cancelled: "Sent when booking is cancelled",
};

// A booking cancelled through the cancellation flow is stored as Refunded with a cancelledAt —
// shown (and filtered) as "Cancelled" so it's told apart from a plain manual refund.
const isCancelledInvite = (i: { status: string; cancelled?: boolean }) => i.status === "Cancelled" || !!i.cancelled;
const inviteStatusLabel = (i: { status: string; cancelled?: boolean }) => (isCancelledInvite(i) ? "Cancelled" : i.status);

/* ── Automated Ticket Status Workspace ─────────────────── */
function EmailWorkspace({
  templates,
  active,
  setActive,
  update,
  onSave,
  onSend,
}: {
  templates: EmailTemplate[];
  active: TicketEmailStatus;
  setActive: (s: TicketEmailStatus) => void;
  update: (status: TicketEmailStatus, field: "subject" | "bodyHtml" | "autoSend", value: string | boolean) => void;
  onSave: (status: TicketEmailStatus) => Promise<void>;
  onSend: (status: TicketEmailStatus) => Promise<{ sent: number; failed: number; skipped?: number; total: number } | null>;
}) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<string | null>(null);
  const [view, setView] = useState<"split" | "editor" | "preview">("split");
  const current = templates.find((t) => t.status === active) ?? templates[0];

  const save = async () => {
    setSaved(false);
    setSendResult(null);
    setSaving(true);
    try {
      await onSave(current.status);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setSendResult("Could not save changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const send = async () => {
    setSending(true);
    setSendResult(null);
    try {
      const result = await onSend(current.status);
      if (result) {
        setSendResult(`Sent to ${result.sent} of ${result.total}. Skipped ${result.skipped ?? 0}. Failed ${result.failed}.`);
      }
    } catch {
      setSendResult("Delivery could not be confirmed. Check before retrying.");
    } finally {
      setSending(false);
      setTimeout(() => setSendResult(null), 4500);
    }
  };

  return (
    <div className="flex flex-col">
      {/* Modern Topic Cards */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-white/10 bg-slate-50/40 dark:bg-white/[0.02]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {templates.map((t) => {
            const isSelected = active === t.status;
            return (
              <button
                key={t.status}
                type="button"
                onClick={() => setActive(t.status)}
                className={`text-left rounded-xl p-3 border transition-all cursor-pointer min-w-0 ${
                  isSelected
                    ? "bg-gradient-to-br from-emerald-500/15 via-violet-500/10 to-transparent border-emerald-500/55 shadow-md shadow-emerald-500/10"
                    : "bg-white/70 dark:bg-slate-900/50 border-slate-200/80 dark:border-white/10 hover:border-emerald-500/35"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900 dark:text-white truncate">{t.status}</span>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      t.autoSend ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" : "bg-slate-300 dark:bg-slate-600"
                    }`}
                  />
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                  {STATUS_DESC[t.status] ?? (t.autoSend ? "Auto-send active" : "Manual trigger")}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-white/10 bg-slate-50/60 dark:bg-slate-900/30">
        <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border shrink-0 ${STATUS_PILL[current.status] ?? "bg-slate-500/15 text-slate-500 border-slate-500/25"}`}>
          {current.status}
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Auto-send</span>
          <button
            type="button"
            role="switch"
            aria-checked={current.autoSend}
            aria-label={`Auto-send for ${current.status}`}
            onClick={() => update(current.status, "autoSend", !current.autoSend)}
            className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${current.autoSend ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"}`}
          >
            <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${current.autoSend ? "translate-x-4" : ""}`} />
          </button>
          <span className={`text-[10px] font-black ${current.autoSend ? "text-emerald-500" : "text-slate-400"}`}>
            {current.autoSend ? "ON" : "OFF"}
          </span>
        </div>

        <div className="flex-1 min-w-0" />

        {sendResult && (
          <span role="status" className="text-xs font-semibold text-violet-700 dark:text-violet-200 bg-violet-500/10 border border-violet-500/25 px-2.5 py-1 rounded-lg">
            {sendResult}
          </span>
        )}

        <EmailViewSwitch view={view} onChange={setView} />

        {!current.autoSend && (
          <button
            type="button"
            onClick={send}
            disabled={sending}
            className="inline-flex items-center gap-1.5 text-[11px] px-3.5 py-1.5 rounded-xl shrink-0 font-bold bg-sky-600 hover:bg-sky-500 text-white transition-all disabled:opacity-60 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {sending ? "Sending…" : "Send Now"}
          </button>
        )}

        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-1.5 text-[11px] px-4 py-1.5 rounded-xl shrink-0 font-bold text-white shadow-md shadow-violet-600/20 hover:brightness-110 transition-all disabled:opacity-60 cursor-pointer"
          style={{
            background: saved
              ? "linear-gradient(135deg, #10b981 0%, #059669 100%)"
              : "linear-gradient(135deg, #7c3aed 0%, #c026d3 100%)",
          }}
        >
          {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
          {saving ? "Saving…" : saved ? "Saved" : "Save"}
        </button>
      </div>

      {/* Subject */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-white/10 bg-white/70 dark:bg-slate-950/50">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider w-14 shrink-0">Subject</span>
          <input
            type="text"
            value={current.subject}
            onChange={(e) => update(current.status, "subject", e.target.value)}
            aria-label="Email subject"
            placeholder="Email subject line…"
            className="min-w-0 flex-1 bg-transparent text-sm font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Editor / Preview */}
      <div className={`${view === "split" ? "grid grid-cols-1 lg:grid-cols-2" : "flex flex-col"} min-h-[480px]`}>
        {(view === "split" || view === "editor") && (
          <div className={`p-3 sm:p-4 flex flex-col ${view === "split" ? "border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-white/10" : ""} min-h-[480px]`}>
            <RichEmailEditor
              value={current.bodyHtml}
              onChange={(html) => update(current.status, "bodyHtml", html)}
              variables={TICKET_EMAIL_VARIABLES}
            />
          </div>
        )}
        {(view === "split" || view === "preview") && (
          <div className="bg-slate-50/60 dark:bg-slate-900/30 p-3 sm:p-5 overflow-y-auto">
            <EmailPreview reason={EMAIL_REASON.ticket} subject={current.subject} bodyHtml={current.bodyHtml} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Custom Email Workspace ─────────────────────────────── */
function CustomEmailWorkspace({
  allAttendees,
  ticketTypes,
  log,
  onSent,
}: {
  allAttendees: { id: string; name: string; email: string }[];
  ticketTypes: TicketTypeGroup[];
  log: SentEmailLogRow[];
  onSent: () => void;
}) {
  const [subject, setSubject] = useState("");
  const [sendTo, setSendTo] = useState("all");
  const [dropOpen, setDropOpen] = useState(false);
  const [bodyHtml, setBodyHtml] = useState(
    "<p>Dear [Attendee Name],</p><p>Replace this text with your custom message.</p><p>Cheers,<br>[Festival Name] Team</p>",
  );
  const [view, setView] = useState<"split" | "editor" | "preview">("split");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [emailSearch, setEmailSearch] = useState("");

  const options = [
    { id: "all", label: "All Attendees", count: allAttendees.length },
    ...ticketTypes.map((t) => ({ id: t.id, label: t.name, count: t.recipients.length })),
  ];
  const selectedOption = options.find((o) => o.id === sendTo) ?? options[0];

  const handleSend = async () => {
    if (!subject.trim() || sending) return;
    setSending(true);
    setSendError(null);
    try {
      const res = await fetch("/api/v1/organizer/ticket-emails/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sendTo, subject, bodyHtml }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSendError(json.error?.message ?? "Failed to send the email. Please try again.");
        return;
      }
      setSent(true);
      onSent();
      setTimeout(() => setSent(false), 2500);
    } finally {
      setSending(false);
    }
  };

  const filteredEmails = log.filter(
    (e) =>
      e.subject.toLowerCase().includes(emailSearch.toLowerCase()) ||
      e.toLabel.toLowerCase().includes(emailSearch.toLowerCase()),
  );

  return (
    <div className="flex flex-col">
      {/* Send To + Subject bar */}
      <div className="px-4 sm:px-5 py-4 border-b border-slate-100 dark:border-white/10 bg-white/70 dark:bg-slate-950/50">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="min-w-0">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1.5">Send To</span>
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropOpen((o) => !o)}
                className="w-full text-left flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50/90 dark:bg-slate-900/70 text-sm font-bold text-slate-800 dark:text-white hover:border-violet-500/40 transition-all cursor-pointer"
              >
                <span className="truncate">
                  {selectedOption.label} ({selectedOption.count})
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${dropOpen ? "rotate-180" : ""}`} />
              </button>
              {dropOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setDropOpen(false)} />
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[220px] rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 shadow-2xl z-40 overflow-hidden">
                    {options.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          setSendTo(o.id);
                          setDropOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-bold transition-colors cursor-pointer ${
                          sendTo === o.id
                            ? "bg-violet-600 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
                        }`}
                      >
                        <span className="truncate">{o.label}</span>
                        <span className={`text-xs shrink-0 ${sendTo === o.id ? "text-white/80" : "text-slate-400"}`}>
                          {o.count}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1.5">Subject</span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-label="Email subject"
              placeholder="Write a clear email subject line…"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50/90 dark:bg-slate-900/70 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
        </div>
      </div>

      {/* View + Send Bar */}
      <div className="flex flex-wrap items-center gap-3 px-4 sm:px-5 py-2.5 border-b border-slate-100 dark:border-white/10 bg-slate-50/60 dark:bg-slate-900/30">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          Sending to <strong className="text-slate-900 dark:text-white">{selectedOption.count}</strong> recipient{selectedOption.count !== 1 ? "s" : ""}
        </span>
        <div className="flex-1" />
        <EmailViewSwitch view={view} onChange={setView} />
        <button
          type="button"
          onClick={handleSend}
          disabled={!subject.trim() || sending}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-[11px] font-bold text-white shadow-md shadow-violet-600/20 hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          style={{
            background: sent
              ? "linear-gradient(135deg, #10b981 0%, #059669 100%)"
              : "linear-gradient(135deg, #7c3aed 0%, #c026d3 100%)",
          }}
        >
          {sent ? (
            <>
              <Check className="w-3.5 h-3.5" />
              Sent!
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5" />
              {sending ? "Sending…" : "Send Email"}
            </>
          )}
        </button>
      </div>

      {sendError && (
        <p role="alert" className="px-5 pt-3 text-xs font-bold text-rose-500 flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {sendError}
        </p>
      )}

      {/* Editor / Preview */}
      <div className={`${view === "split" ? "grid grid-cols-1 lg:grid-cols-2" : "flex flex-col"} min-h-[480px]`}>
        {(view === "split" || view === "editor") && (
          <div className={`p-3 sm:p-4 flex flex-col ${view === "split" ? "border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-white/10" : ""} min-h-[480px]`}>
            <RichEmailEditor value={bodyHtml} onChange={setBodyHtml} variables={TICKET_EMAIL_VARIABLES} />
          </div>
        )}
        {(view === "split" || view === "preview") && (
          <div className="bg-slate-50/60 dark:bg-slate-900/30 p-3 sm:p-5 overflow-y-auto">
            <EmailPreview reason={EMAIL_REASON.ticket} subject={subject} bodyHtml={bodyHtml} />
          </div>
        )}
      </div>

      {/* Sent History */}
      <div className="px-4 sm:px-5 py-5 border-t border-slate-100 dark:border-white/10 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider">
            Previous Emails ({filteredEmails.length})
          </p>
          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={emailSearch}
              onChange={(e) => setEmailSearch(e.target.value)}
              placeholder="Search sent emails…"
              className="w-full bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary"
            />
          </div>
        </div>
        <div className="space-y-2">
          {filteredEmails.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/10 py-8 text-center">
              <Mail className="w-6 h-6 text-slate-400 mx-auto mb-1.5 opacity-60" />
              <p className="text-xs font-semibold text-slate-400">No custom emails sent yet.</p>
            </div>
          ) : (
            filteredEmails.map((e) => (
              <div
                key={e.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-slate-900/40 hover:border-violet-500/35 transition-all"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{e.subject}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    To: {e.toLabel} · {e.recipientCount} recipient{e.recipientCount !== 1 ? "s" : ""}
                    {e.failedCount > 0 && <span className="text-amber-500 font-semibold"> · {e.failedCount} failed</span>} ·{" "}
                    {new Date(e.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/25 text-[10px] font-bold rounded-full shrink-0">
                  Custom
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Invite Workspace ───────────────────────────────────── */
function InviteWorkspace({ festivalName }: { festivalName: string }) {
  const [ticketTypes, setTicketTypes] = useState<TicketTypeOption[]>([]);
  const [venues, setVenues] = useState<VenueOption[]>([]);
  const [dateGroups, setDateGroups] = useState<TicketDateGroup[]>([]);
  const [invitations, setInvitations] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const loadTicketTypes = useCallback(async () => {
    const res = await fetch("/api/v1/organizer/tickets");
    const json = await res.json().catch(() => ({ data: { tickets: [] } }));
    setTicketTypes(
      (json.data?.tickets ?? []).map((t: { id: string; name: string; priceValue: number; available: number; formConfig: TicketTypeOption["formConfig"] }) => ({
        id: t.id,
        name: t.name,
        priceValue: t.priceValue,
        available: t.available,
        formConfig: t.formConfig ?? null,
      })),
    );
    setVenues(json.data?.venues ?? []);
    setDateGroups(json.data?.dateGroups ?? []);
  }, []);

  const loadInvitations = useCallback(async () => {
    const res = await fetch("/api/v1/organizer/tickets/attendees");
    const json = await res.json().catch(() => ({ data: { attendees: [] } }));
    setInvitations((json.data?.attendees ?? []).filter((a: Attendee) => a.source === "manual"));
  }, []);

  useEffect(() => {
    (async () => {
      await Promise.all([loadTicketTypes(), loadInvitations()]);
      setLoading(false);
    })();
  }, [loadTicketTypes, loadInvitations]);

  const handleAdd = async (values: AddAttendeeValues) => {
    const res = await fetch("/api/v1/organizer/tickets/attendees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't invite this attendee.");
    await Promise.all([loadTicketTypes(), loadInvitations()]);

    const venueName = values.venueId ? venues.find((v) => v.id === values.venueId)?.name ?? null : null;
    const eventInfo =
      [venueName, values.date ? formatDate(values.date) : null, values.time ? formatTime(values.time) : null]
        .filter(Boolean)
        .join(" · ") || null;
    printInvoice({
      festivalName,
      festivalLocation: "",
      bookingRef: json.data.bookingRef,
      buyerName: values.buyerName,
      buyerEmail: values.buyerEmail,
      buyerPhone: values.buyerPhone || null,
      ticketTypeName: ticketTypes.find((t) => t.id === values.ticketTypeId)?.name ?? "",
      quantity: values.quantity,
      unitPrice: values.amount / values.quantity,
      total: values.amount,
      currency: "USD",
      paymentMethod: values.paymentMethod,
      issuedAt: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      eventInfo,
    });
  };

  const filtered = invitations.filter((i) => {
    const matchFilter = statusFilter === "All" || inviteStatusLabel(i) === statusFilter;
    const matchSearch =
      i.buyerName.toLowerCase().includes(search.toLowerCase()) ||
      i.buyerEmail.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  return (
    <div className="flex flex-col">
      <div className="px-4 sm:px-5 py-4 border-b border-slate-100 dark:border-white/10 bg-white/70 dark:bg-slate-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Invite a guest directly — issues a real ticket (complimentary or paid) and emails them the confirmation.
        </p>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          disabled={loading || ticketTypes.length === 0}
          className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold shadow-md shadow-violet-600/20 hover:brightness-110 transition-all disabled:opacity-50 cursor-pointer"
          style={{ background: "linear-gradient(135deg, #7c3aed 0%, #c026d3 100%)" }}
        >
          <UserPlus className="w-3.5 h-3.5" />
          Add / Invite Attendee
        </button>
      </div>
      {!loading && ticketTypes.length === 0 && (
        <p className="px-5 py-3 text-xs font-semibold text-amber-600 dark:text-amber-300 bg-amber-500/10 border-b border-amber-500/20">
          Create a ticket type first (Manage Tickets) before inviting attendees.
        </p>
      )}

      {/* Previous invitations */}
      <div className="px-4 sm:px-5 py-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider">
            Previous Invitations ({filtered.length})
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 sm:flex-none">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search…"
                className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary w-full sm:w-40"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary"
            >
              {["All", "Confirmed", "Refunded", "Partially Refunded", "Cancelled"].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="space-y-2">
          {loading ? (
            <InlineLoadingBar label="Loading invitations…" />
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/10 py-8 text-center">
              <Users className="w-6 h-6 text-slate-400 mx-auto mb-1.5 opacity-60" />
              <p className="text-xs font-semibold text-slate-400">No invitations found.</p>
            </div>
          ) : (
            filtered.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-slate-900/40 hover:border-violet-500/35 transition-all"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{inv.buyerName}</p>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ATTENDEE_STATUS_PILL[inviteStatusLabel(inv)] ?? "bg-slate-500/15 text-slate-500"}`}>
                      {inviteStatusLabel(inv)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 break-all">
                    {inv.buyerEmail} · {inv.ticketType} × {inv.quantity} · {inv.paymentMethod} · {inv.total} · {inv.date}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <AddAttendeeModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        ticketTypes={ticketTypes}
        venues={venues}
        dateGroups={dateGroups}
        onSubmit={handleAdd}
      />
    </div>
  );
}

/* ── Page ────────────────────────────────────────────────── */
export default function OrgTicketSetupPanel() {
  const [tab, setTab] = useState<Tab>("email-setup");
  const [activeStatus, setActiveStatus] = useState<TicketEmailStatus>("Confirmation");
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [recipients, setRecipients] = useState<{
    festivalName: string | null;
    allAttendees: { id: string; name: string; email: string }[];
    ticketTypes: TicketTypeGroup[];
  }>({ festivalName: null, allAttendees: [], ticketTypes: [] });
  const [log, setLog] = useState<SentEmailLogRow[]>([]);

  const { loading, failed, reload } = usePanelRequest("mount", async (signal) => {
    const [templatesRes, recipientsRes, logRes] = await Promise.all([
      fetch("/api/v1/organizer/ticket-email-templates", { signal }),
      fetch("/api/v1/organizer/ticket-emails/recipients", { signal }),
      fetch("/api/v1/organizer/ticket-emails/log", { signal }),
    ]);
    if (!templatesRes.ok || !recipientsRes.ok || !logRes.ok) throw new Error("Email settings unavailable");
    const [rows, audience, history] = await Promise.all([templatesRes.json(), recipientsRes.json(), logRes.json()]);
    if (signal.aborted) return;
    if (!rows.data?.length || !audience.data || !Array.isArray(history.data)) throw new Error("Incomplete settings");
    setTemplates(rows.data);
    setRecipients(audience.data);
    setLog(history.data);
  });

  const updateTemplate = (status: TicketEmailStatus, field: "subject" | "bodyHtml" | "autoSend", value: string | boolean) =>
    setTemplates((p) => p.map((t) => (t.status === status ? { ...t, [field]: value } : t)));

  const saveTemplate = async (status: TicketEmailStatus) => {
    const t = templates.find((x) => x.status === status);
    if (!t) return;
    const response = await fetch("/api/v1/organizer/ticket-email-templates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: t.status, subject: t.subject, bodyHtml: t.bodyHtml, autoSend: t.autoSend }),
    });
    if (!response.ok) throw new Error("Template not saved");
  };

  const sendTemplate = async (status: TicketEmailStatus) => {
    const t = templates.find((x) => x.status === status);
    if (!t) return null;
    const res = await fetch("/api/v1/organizer/ticket-email-templates/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: t.status, subject: t.subject, bodyHtml: t.bodyHtml }),
    });
    const json = await res.json().catch(() => ({}));
    if (json.error?.code === "NO_RECIPIENTS") return { sent: 0, failed: 0, skipped: 0, total: 0 };
    if (!res.ok || !json.data) throw new Error("Delivery unconfirmed");
    return json.data as { sent: number; failed: number; skipped?: number; total: number };
  };

  const autoOnCount = templates.filter((t) => t.autoSend).length;

  if (failed) {
    return (
      <div role="alert" className="glass rounded-2xl p-6 flex flex-wrap items-center gap-3 border border-rose-500/20">
        <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
        <span className="text-sm text-slate-700 dark:text-slate-200">Ticket email settings are unavailable. Check owner access.</span>
        <button type="button" onClick={reload} className="font-bold text-sm underline text-violet-500 cursor-pointer">
          Try again
        </button>
      </div>
    );
  }
  if (loading) {
    return (
      <PanelLoadingState
        label="Loading Ticket Email Setup…"
        subtitle="Syncing ticket confirmation templates and email triggers"
        rows={4}
      />
    );
  }

  const tabs = [
    {
      id: "email-setup" as Tab,
      label: "Attendee Email Setup",
      desc: "Automated emails on ticket confirmation, refunds & cancellations",
      count: templates.length,
      countLabel: "templates",
      icon: <CheckCircle2 className="w-5 h-5" />,
      activeBorder: "border-emerald-500/60 shadow-lg shadow-emerald-500/15 bg-gradient-to-br from-emerald-500/15 via-violet-500/5 to-transparent",
      idleBorder: "border-slate-200/70 dark:border-white/10 hover:border-emerald-500/35",
      iconActive: "bg-emerald-600 text-white",
      iconIdle: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
    },
    {
      id: "custom-email" as Tab,
      label: "Custom Email",
      desc: "Send a personalised update to all or specific ticket holders",
      count: log.length,
      countLabel: "sent",
      icon: <Mail className="w-5 h-5" />,
      activeBorder: "border-sky-500/60 shadow-lg shadow-sky-500/15 bg-gradient-to-br from-sky-500/15 via-violet-500/5 to-transparent",
      idleBorder: "border-slate-200/70 dark:border-white/10 hover:border-sky-500/35",
      iconActive: "bg-sky-600 text-white",
      iconIdle: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
    },
    {
      id: "invite" as Tab,
      label: "Add / Invite Attendee",
      desc: "Issue a complimentary or paid guest ticket with instant email",
      count: recipients.allAttendees.length,
      countLabel: "attendees",
      icon: <UserPlus className="w-5 h-5" />,
      activeBorder: "border-violet-500/60 shadow-lg shadow-violet-500/15 bg-gradient-to-br from-violet-500/15 via-fuchsia-500/5 to-transparent",
      idleBorder: "border-slate-200/70 dark:border-white/10 hover:border-violet-500/35",
      iconActive: "bg-violet-600 text-white",
      iconIdle: "bg-violet-500/10 text-violet-600 dark:text-violet-300",
    },
  ];

  return (
    <div className="space-y-5 pb-6">
      {/* Studio Hero Header */}
      <div className="glass rounded-2xl p-5 sm:p-6 border border-slate-200/70 dark:border-white/10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #10b981 0%, #7c3aed 55%, transparent 75%)" }}
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 text-[10px] font-black uppercase tracking-widest mb-2">
              <Sparkles className="w-3 h-3" />
              Box Office Messaging Studio
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Ticket Email Setup
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              Configure automated ticket receipts, broadcast custom announcements to ticket holders, and invite VIP guests effortlessly.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300 text-xs font-bold self-start sm:self-center shrink-0">
            <Ticket className="w-3.5 h-3.5" />
            {recipients.allAttendees.length} {recipients.allAttendees.length === 1 ? "Attendee" : "Attendees"}
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <EmailKpiGrid
        items={[
          { label: "Templates", value: templates.length, tone: "violet", icon: <Mail className="w-4 h-4" /> },
          { label: "Auto-send ON", value: autoOnCount, tone: "emerald", icon: <Zap className="w-4 h-4" /> },
          { label: "Attendees", value: recipients.allAttendees.length, tone: "sky", icon: <Users className="w-4 h-4" /> },
          { label: "Custom Sent", value: log.length, tone: "amber", icon: <Send className="w-4 h-4" /> },
        ]}
      />

      {/* Tab bar — card style */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {tabs.map((t) => {
          const isActive = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`glass relative flex items-start gap-3 p-4 sm:p-5 rounded-2xl border text-left transition-all cursor-pointer w-full min-w-0 ${
                isActive ? t.activeBorder : t.idleBorder
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${isActive ? t.iconActive : t.iconIdle}`}>
                {t.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-sm font-black text-slate-900 dark:text-white">{t.label}</p>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {t.count} {t.countLabel}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 mt-1">
                  {t.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Workspace Card */}
      <div className="glass rounded-2xl overflow-hidden border border-slate-200/70 dark:border-white/10">
        {tab === "email-setup" && (
          <>
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">Automated Ticket Status Emails</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Sent automatically when a ticket is confirmed, refunded, partially refunded, or cancelled.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[10px] font-black text-slate-400 shrink-0">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" />Auto-send ON</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />Manual</span>
              </div>
            </div>
            <EmailWorkspace
              templates={templates}
              active={activeStatus}
              setActive={setActiveStatus}
              update={updateTemplate}
              onSave={saveTemplate}
              onSend={sendTemplate}
            />
          </>
        )}

        {tab === "custom-email" && (
          <>
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
              <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">Email Attendees</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Send a custom message to all ticket holders or a specific ticket tier.
              </p>
            </div>
            <CustomEmailWorkspace
              allAttendees={recipients.allAttendees}
              ticketTypes={recipients.ticketTypes}
              log={log}
              onSent={reload}
            />
          </>
        )}

        {tab === "invite" && (
          <>
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
              <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">Add / Invite Attendee</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Invite specific guests directly with a real ticket and confirmation email.
              </p>
            </div>
            <InviteWorkspace festivalName={recipients.festivalName ?? "your festival"} />
          </>
        )}
      </div>
    </div>
  );
}
