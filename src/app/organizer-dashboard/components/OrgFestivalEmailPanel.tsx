"use client";

import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Mail,
  MailCheck,
  Save,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Zap,
} from "lucide-react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { PanelLoadingState } from "@/components/dashboard/WorkspaceAccessLoader";
import { EmailPreview } from "./EmailPreviewParts";
import { EmailKpiGrid, EmailViewSwitch, RichEmailEditor } from "./shared/RichEmailEditor";
import { EMAIL_REASON } from "@/lib/email-policy";
import FestivalFlagToggle from "./FestivalFlagToggle";
import {
  DEFAULT_SELECTION_TEMPLATES,
  DEFAULT_SUBMISSION_TEMPLATES,
  FESTIVAL_EMAIL_VARIABLES,
  type SelectionStatus,
  type SubmissionStatus,
} from "@/lib/festival-email-defaults";

interface EmailTemplate<S extends string> {
  status: S;
  subject: string;
  bodyHtml: string;
  autoSend: boolean;
}

const STATUS_PILL: Record<string, string> = {
  "Selected":           "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  "Nominee":            "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/25",
  "Winner":             "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25",
  "Not Selected":       "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25",
  "Under Review":       "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/25",
  "Award/Prize Winner": "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/25",
  "Finalist":           "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/25",
  "Semi-Finalist":      "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
  "Quarter-Finalist":   "bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/25",
  "Group Stage":        "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/25",
  "Honourable Mention": "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/25",
  "In Consideration":   "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/25",
  "Disqualified":       "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/25",
  "Withdrawn":          "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25",
};

type TopicFilter = "all" | "auto" | "manual";

function EmailWorkspace<S extends string>({
  templates,
  active,
  setActive,
  update,
  onSave,
  onSend,
  canManage,
}: {
  templates: EmailTemplate<S>[];
  active: S;
  setActive: (s: S) => void;
  update: (status: S, field: "subject" | "bodyHtml" | "autoSend", value: string | boolean) => void;
  canManage: boolean;
  onSave: (status: S) => Promise<void>;
  onSend: (status: S) => Promise<{ sent: number; failed: number; skipped?: number; total: number } | null>;
}) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<string | null>(null);
  const [view, setView] = useState<"split" | "editor" | "preview">("split");
  const [topicQuery, setTopicQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState<TopicFilter>("all");

  const current = templates.find((t) => t.status === active) ?? templates[0];

  const visibleTemplates = templates.filter((t) => {
    const matchFilter =
      topicFilter === "all" || (topicFilter === "auto" ? t.autoSend : !t.autoSend);
    const q = topicQuery.trim().toLowerCase();
    const matchQuery =
      !q || t.status.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q);
    return matchFilter && matchQuery;
  });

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
      {/* Topic Filter & Search Bar */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-white/10 bg-slate-50/40 dark:bg-white/[0.02] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-1">
              Topics
            </span>
            {(
              [
                { id: "all" as const, label: `All (${templates.length})` },
                { id: "auto" as const, label: `Auto-send (${templates.filter((t) => t.autoSend).length})` },
                { id: "manual" as const, label: `Manual (${templates.filter((t) => !t.autoSend).length})` },
              ]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTopicFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black border transition-all cursor-pointer ${
                  topicFilter === f.id
                    ? "bg-violet-500/15 border-violet-500/40 text-violet-700 dark:text-violet-200"
                    : "border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:border-violet-500/30"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={topicQuery}
              onChange={(e) => setTopicQuery(e.target.value)}
              placeholder="Filter email topics…"
              aria-label="Filter email topics"
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        {/* Modern Template Topic Cards */}
        {visibleTemplates.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">No email topics match your filter.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
            {visibleTemplates.map((t) => {
              const isSelected = active === t.status;
              return (
                <button
                  key={t.status}
                  type="button"
                  onClick={() => setActive(t.status)}
                  className={`text-left rounded-xl px-3 py-2.5 border transition-all cursor-pointer min-w-0 ${
                    isSelected
                      ? "bg-gradient-to-br from-violet-600/20 to-fuchsia-600/15 border-violet-500/60 shadow-md shadow-violet-500/10"
                      : "bg-white/70 dark:bg-slate-900/50 border-slate-200/80 dark:border-white/10 hover:border-violet-500/35 hover:bg-violet-500/[0.04]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={`text-[11px] font-black truncate ${isSelected ? "text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-200"}`}>
                      {t.status}
                    </span>
                    <span
                      title={t.autoSend ? "Auto-send ON" : "Manual only"}
                      className={`w-2 h-2 rounded-full shrink-0 ${t.autoSend ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" : "bg-slate-300 dark:bg-slate-600"}`}
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 truncate mt-1">
                    {t.autoSend ? "Auto-send active" : "Manual trigger"}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Editor + Controls Area */}
      {!canManage ? (
        <div className="p-4 sm:p-5">
          <EmailPreview reason={EMAIL_REASON.submission} subject={current.subject} bodyHtml={current.bodyHtml} />
        </div>
      ) : (
        <div className="flex flex-col">
          {/* Active Topic Toolbar */}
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
                className="inline-flex items-center gap-1.5 text-[11px] px-3.5 py-1.5 rounded-xl shrink-0 font-bold transition-all bg-sky-600 hover:bg-sky-500 text-white disabled:opacity-60 cursor-pointer"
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

          {/* Subject Line Input */}
          <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-white/10 bg-white/70 dark:bg-slate-950/50">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider w-14 shrink-0">
                Subject
              </span>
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

          {/* Editor / Preview Split Studio */}
          <div className={`${view === "split" ? "grid grid-cols-1 lg:grid-cols-2" : "flex flex-col"} min-h-[480px]`}>
            {(view === "split" || view === "editor") && (
              <div className={`p-3 sm:p-4 flex flex-col ${view === "split" ? "border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-white/10" : ""} min-h-[480px]`}>
                <RichEmailEditor
                  value={current.bodyHtml}
                  onChange={(html) => update(current.status, "bodyHtml", html)}
                  variables={FESTIVAL_EMAIL_VARIABLES}
                />
              </div>
            )}
            {(view === "split" || view === "preview") && (
              <div className="bg-slate-50/60 dark:bg-slate-900/30 p-3 sm:p-5 overflow-y-auto">
                <EmailPreview reason={EMAIL_REASON.submission} subject={current.subject} bodyHtml={current.bodyHtml} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrgFestivalEmailPanel() {
  const [tab, setTab] = useState<"selection" | "submission">("selection");
  const [activeSelection, setActiveSelection] = useState<SelectionStatus>("Selected");
  const [activeSubmission, setActiveSubmission] = useState<SubmissionStatus>("In Consideration");
  const [notifyMode, setNotifyMode] = useState<"on-date" | "immediately">("on-date");
  const [notificationDate, setNotificationDate] = useState<string | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [notifyFailed, setNotifyFailed] = useState(false);
  const [savingNotifyMode, setSavingNotifyMode] = useState(false);

  const [selTpl, setSelTpl] = useState<EmailTemplate<SelectionStatus>[]>(DEFAULT_SELECTION_TEMPLATES as EmailTemplate<SelectionStatus>[]);
  const [subTpl, setSubTpl] = useState<EmailTemplate<SubmissionStatus>[]>(DEFAULT_SUBMISSION_TEMPLATES as EmailTemplate<SubmissionStatus>[]);

  const { loading, failed: loadFailed, reload: loadAll } = usePanelRequest("mount", async (signal) => {
    const res = await fetch("/api/v1/organizer/festival-email-templates", { signal });
    const json = await res.json().catch(() => ({ data: null }));
    if (!res.ok) throw new Error("Dashboard data unavailable");
    if (signal.aborted) return;
    if (json.data) {
      setCanManage(json.data.canManage === true);
      setSelTpl(json.data.selection);
      setSubTpl(json.data.submission);
      setNotifyMode(json.data.resultNotifyMode);
      setNotificationDate(json.data.notificationDate);
    }
  });

  const updateSel = (status: SelectionStatus, field: "subject" | "bodyHtml" | "autoSend", value: string | boolean) =>
    setSelTpl((p) => p.map((t) => (t.status === status ? { ...t, [field]: value } : t)));
  const updateSub = (status: SubmissionStatus, field: "subject" | "bodyHtml" | "autoSend", value: string | boolean) =>
    setSubTpl((p) => p.map((t) => (t.status === status ? { ...t, [field]: value } : t)));

  const saveTemplate = async (category: "selection" | "submission", status: string) => {
    const list = category === "selection" ? selTpl : subTpl;
    const t = list.find((x) => x.status === status);
    if (!t) return;
    const response = await fetch("/api/v1/organizer/festival-email-templates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, status, subject: t.subject, bodyHtml: t.bodyHtml, autoSend: t.autoSend }),
    });
    if (!response.ok) throw new Error("Template not saved");
  };

  const sendTemplate = async (category: "selection" | "submission", status: string) => {
    const list = category === "selection" ? selTpl : subTpl;
    const t = list.find((x) => x.status === status);
    if (!t) return null;
    const res = await fetch("/api/v1/organizer/festival-email-templates/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, status, subject: t.subject, bodyHtml: t.bodyHtml }),
    });
    const json = await res.json().catch(() => ({}));
    if (json.error?.code === "NO_RECIPIENTS") return { sent: 0, failed: 0, skipped: 0, total: 0 };
    if (!res.ok || !json.data) throw new Error("Delivery unconfirmed");
    return json.data as { sent: number; failed: number; skipped?: number; total: number };
  };

  const changeNotifyMode = async (mode: "on-date" | "immediately") => {
    if (!canManage || savingNotifyMode) return;
    setNotifyFailed(false);
    setSavingNotifyMode(true);
    try {
      const response = await fetch("/api/v1/organizer/festival-email-templates/notify-mode", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resultNotifyMode: mode }),
      });
      if (!response.ok) throw new Error("Preference not saved");
      setNotifyMode(mode);
    } catch {
      setNotifyFailed(true);
    } finally {
      setSavingNotifyMode(false);
    }
  };

  const autoOnSel = selTpl.filter((t) => t.autoSend).length;
  const autoOnSub = subTpl.filter((t) => t.autoSend).length;

  if (loadFailed) {
    return (
      <div role="alert" className="glass rounded-2xl p-6 flex flex-wrap items-center gap-3 border border-rose-500/20">
        <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
        <span className="text-sm text-slate-700 dark:text-slate-200">Unable to load this section.</span>
        <button type="button" className="font-bold text-sm underline text-violet-500 cursor-pointer" onClick={loadAll}>
          Try again
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <PanelLoadingState
        label="Loading Festival Email Setup…"
        subtitle="Loading submission status templates and delivery settings"
        rows={4}
      />
    );
  }

  return (
    <div className="space-y-5 pb-6">
      {/* Studio Hero Header */}
      <div className="glass rounded-2xl p-5 sm:p-6 border border-slate-200/70 dark:border-white/10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #7c3aed 0%, #38bdf8 55%, transparent 75%)" }}
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300 text-[10px] font-black uppercase tracking-widest mb-2">
              <Sparkles className="w-3 h-3" />
              Automated Outreach Studio
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Festival Email Setup
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              Design creator &amp; submitter emails for every judging &amp; submission milestone, preview in Desktop or Mobile inbox mode, and control auto-send timing.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 text-xs font-bold self-start sm:self-center shrink-0">
            <Zap className="w-3.5 h-3.5" />
            {autoOnSel + autoOnSub} Auto-send Active
          </div>
        </div>
      </div>

      {/* Auto-Confirm Toggle */}
      <div className="glass rounded-2xl p-1 border border-slate-200/70 dark:border-white/10">
        <FestivalFlagToggle
          flag="autoConfirm"
          label="Auto-Confirm Submissions"
          description="Automatically send confirmation email on submission"
        />
      </div>

      {/* KPI Strip */}
      <EmailKpiGrid
        items={[
          { label: "Selection", value: selTpl.length, tone: "violet", icon: <CheckCircle2 className="w-4 h-4" /> },
          { label: "Submission", value: subTpl.length, tone: "sky", icon: <Mail className="w-4 h-4" /> },
          { label: "Auto-send (Sel)", value: autoOnSel, tone: "emerald", icon: <MailCheck className="w-4 h-4" /> },
          { label: "Auto-send (Sub)", value: autoOnSub, tone: "amber", icon: <Zap className="w-4 h-4" /> },
        ]}
      />

      {/* Category Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(
          [
            {
              key: "selection" as const,
              label: "Selection Emails",
              desc: "Official selection, finalists, nominees, winners, and regret notices sent as judging concludes.",
              count: selTpl.length,
              autoCount: autoOnSel,
              icon: <CheckCircle2 className="w-5 h-5" />,
              activeBorder: "border-violet-500/60 shadow-lg shadow-violet-500/15 bg-gradient-to-br from-violet-500/15 via-fuchsia-500/5 to-transparent",
              idleBorder: "border-slate-200/70 dark:border-white/10 hover:border-violet-500/35",
              iconActive: "bg-violet-600 text-white",
              iconIdle: "bg-violet-500/10 text-violet-600 dark:text-violet-300",
            },
            {
              key: "submission" as const,
              label: "Submission Emails",
              desc: "Status updates triggered while entries are under review, in consideration, disqualified, or withdrawn.",
              count: subTpl.length,
              autoCount: autoOnSub,
              icon: <Mail className="w-5 h-5" />,
              activeBorder: "border-sky-500/60 shadow-lg shadow-sky-500/15 bg-gradient-to-br from-sky-500/15 via-violet-500/5 to-transparent",
              idleBorder: "border-slate-200/70 dark:border-white/10 hover:border-sky-500/35",
              iconActive: "bg-sky-600 text-white",
              iconIdle: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
            },
          ]
        ).map((t) => {
          const isActive = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`glass relative flex items-start gap-3.5 p-4 sm:p-5 rounded-2xl border text-left transition-all cursor-pointer ${
                isActive ? t.activeBorder : t.idleBorder
              }`}
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-all ${isActive ? t.iconActive : t.iconIdle}`}>
                {t.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-black text-slate-900 dark:text-white">{t.label}</p>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                    {t.count} templates
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
                    {t.autoCount} auto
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

      {/* Judging Notification Timing Preference */}
      {tab === "selection" && (
        <div className="glass rounded-2xl border border-slate-200/70 dark:border-white/10 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-violet-500 shrink-0" />
            <p className="text-xs font-black text-slate-800 dark:text-white">
              When should entrants be notified of their Judging Status?
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <label
              className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                notifyMode === "on-date"
                  ? "border-violet-500/55 bg-violet-500/[0.08] shadow-sm"
                  : "border-slate-200/80 dark:border-white/10 hover:border-violet-500/30"
              }`}
            >
              <div className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${notifyMode === "on-date" ? "border-violet-500" : "border-slate-300 dark:border-slate-600"}`}>
                {notifyMode === "on-date" && <div className="w-2 h-2 rounded-full bg-violet-500" />}
              </div>
              <div className="flex-1 min-w-0">
                <input
                  type="radio"
                  disabled={!canManage || savingNotifyMode}
                  name="notifyMode"
                  value="on-date"
                  checked={notifyMode === "on-date"}
                  onChange={() => changeNotifyMode("on-date")}
                  className="sr-only"
                />
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  On Festival Notification Date
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  Holds auto-send emails until your official Notification Date so results stay confidential.
                </p>
                {notifyMode === "on-date" && (
                  <div className="mt-2.5 space-y-2">
                    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-violet-500/30">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Scheduled:</span>
                      <span className="text-xs font-black text-violet-600 dark:text-violet-300">
                        {notificationDate
                          ? new Date(notificationDate).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
                          : "Not set"}
                      </span>
                    </div>
                    <p className="flex items-start gap-1.5 text-[10px] text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>Update this date from <strong className="font-black">Manage Festivals → Dates &amp; Deadlines</strong>.</span>
                    </p>
                  </div>
                )}
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                notifyMode === "immediately"
                  ? "border-emerald-500/55 bg-emerald-500/[0.08] shadow-sm"
                  : "border-slate-200/80 dark:border-white/10 hover:border-emerald-500/30"
              }`}
            >
              <div className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${notifyMode === "immediately" ? "border-emerald-500" : "border-slate-300 dark:border-slate-600"}`}>
                {notifyMode === "immediately" && <div className="w-2 h-2 rounded-full bg-emerald-500" />}
              </div>
              <div className="flex-1 min-w-0">
                <input
                  type="radio"
                  disabled={!canManage || savingNotifyMode}
                  name="notifyMode"
                  value="immediately"
                  checked={notifyMode === "immediately"}
                  onChange={() => changeNotifyMode("immediately")}
                  className="sr-only"
                />
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  Immediately on Status Change
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  Sends status emails in real time as soon as you update each submission — ideal for rolling decisions.
                </p>
              </div>
            </label>
          </div>
          {notifyFailed && (
            <p role="alert" className="text-xs font-semibold text-rose-500">
              Could not save notification timing. Please try again.
            </p>
          )}
          {savingNotifyMode && <p className="text-[10px] font-bold text-violet-500">Saving timing preference…</p>}
        </div>
      )}

      {!canManage && (
        <div className="glass rounded-xl px-4 py-3 border border-amber-500/25 bg-amber-500/10 flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          Read-only access. You can preview the current templates.
        </div>
      )}

      {/* Email Studio Workspace */}
      <div className="glass rounded-2xl overflow-hidden border border-slate-200/70 dark:border-white/10">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
              {tab === "selection" ? "Selection Status Templates" : "Submission Status Templates"}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {tab === "selection"
                ? "Pick a selection outcome below to edit copy, tokens, and automation."
                : "Pick a submission milestone below to edit copy, tokens, and automation."}
            </p>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-black text-slate-400 shrink-0">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Auto-send ON
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
              Manual
            </span>
          </div>
        </div>

        {tab === "selection" ? (
          <EmailWorkspace
            canManage={canManage}
            templates={selTpl}
            active={activeSelection}
            setActive={setActiveSelection}
            update={updateSel}
            onSave={(status) => saveTemplate("selection", status)}
            onSend={(status) => sendTemplate("selection", status)}
          />
        ) : (
          <EmailWorkspace
            canManage={canManage}
            templates={subTpl}
            active={activeSubmission}
            setActive={setActiveSubmission}
            update={updateSub}
            onSave={(status) => saveTemplate("submission", status)}
            onSend={(status) => sendTemplate("submission", status)}
          />
        )}
      </div>
    </div>
  );
}
