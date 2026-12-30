"use client";

import { useState, type ReactNode } from "react";
import {
  AlertCircle,
  Award,
  Check,
  ChevronDown,
  FileText,
  Mail,
  Search,
  Send,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { PanelLoadingState } from "@/components/dashboard/WorkspaceAccessLoader";
import { EmailPreview } from "./EmailPreviewParts";
import { EmailKpiGrid, EmailViewSwitch, RichEmailEditor } from "./shared/RichEmailEditor";
import { EMAIL_REASON } from "@/lib/email-policy";

/* ── Types ──────────────────────────────────────────────── */
interface Recipient {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  assignedProjects?: string[];
}

interface RoleGroupData {
  roleId: string;
  roleName: string;
  recipients: Recipient[];
}

interface RecipientsData {
  festivalName: string | null;
  festivalYear: string;
  judges: Recipient[];
  roleGroups: RoleGroupData[];
  projects: string[];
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

interface Template {
  id: string;
  label: string;
  subject: string;
  bodyHtml: string;
}

const VARIABLES = ["[Recipient Name]", "[Festival Name]", "[Festival Year]", "[Role]"] as const;

const JUDGE_TEMPLATES: Template[] = [
  {
    id: "jt-invite",
    label: "Invitation to Judge",
    subject: "Invitation to Judge — [Festival Name] [Festival Year]",
    bodyHtml: "<p>Dear [Recipient Name],</p><p>We would be honoured to have you join our panel of judges for [Festival Name] [Festival Year] as our [Role] judge.</p><p>Please let us know if you're able to accept, and we'll follow up with submission access and scoring guidelines.</p><p>Best regards,<br>The Festival Team</p>",
  },
  {
    id: "jt-reminder",
    label: "Reminder: Scores Due",
    subject: "Reminder: Your scores are due soon",
    bodyHtml: "<p>Dear [Recipient Name],</p><p>This is a friendly reminder that your scores for the [Role] category are due soon.</p><p>Thank you for your time and thoughtful consideration of each submission.</p><p>Best regards,<br>The Festival Team</p>",
  },
  {
    id: "jt-thanks",
    label: "Thank You for Judging",
    subject: "Thank you for judging [Festival Name] [Festival Year]",
    bodyHtml: "<p>Dear [Recipient Name],</p><p>On behalf of the entire team, thank you for generously giving your time and expertise as a judge this year.</p><p>Your feedback made a real difference to every filmmaker who submitted.</p><p>With gratitude,<br>The Festival Team</p>",
  },
];

/* Generic role-invitation template factory, shared by every team-role group */
function roleTemplates(roleLabel: string, prefix: string): Template[] {
  return [
    {
      id: `${prefix}-invite`,
      label: `Invitation to ${roleLabel}`,
      subject: `Invitation: ${roleLabel} — [Festival Name] [Festival Year]`,
      bodyHtml: `<p>Dear [Recipient Name],</p><p>We would be delighted to have you join our team as [Festival Name]'s ${roleLabel} for [Festival Year].</p><p>Please let us know if you're able to accept, and we'll follow up with onboarding details.</p><p>Best regards,<br>The Festival Team</p>`,
    },
    {
      id: `${prefix}-welcome`,
      label: "Welcome to the Team",
      subject: "Welcome to the [Festival Name] team!",
      bodyHtml: `<p>Dear [Recipient Name],</p><p>Welcome aboard as our ${roleLabel} for [Festival Name] [Festival Year]! We're excited to have you with us.</p><p>You'll receive your schedule and onboarding details shortly.</p><p>Best regards,<br>The Festival Team</p>`,
    },
    {
      id: `${prefix}-wrap`,
      label: "Festival Wrap-up & Thanks",
      subject: "Thank you for making [Festival Name] a success!",
      bodyHtml: `<p>Dear [Recipient Name],</p><p>[Festival Name] [Festival Year] wouldn't have run so smoothly without you. Thank you for everything you did as ${roleLabel}.</p><p>We hope to work with you again next year!</p><p>Warm regards,<br>The Festival Team</p>`,
    },
  ];
}

type Group = {
  id: string;
  groupType: "judges" | "role";
  roleId?: string;
  label: string;
  desc: string;
  recipients: Recipient[];
  templates: Template[];
  icon: ReactNode;
  activeBorder: string;
  idleBorder: string;
  iconActive: string;
  iconIdle: string;
};

/* ── Compose Workspace for one recipient group ──────────── */
function ComposeWorkspace({
  group,
  festivalName,
  sentLog,
  onSent,
}: {
  group: Group;
  festivalName: string;
  sentLog: SentEmailLogRow[];
  onSent: () => void;
}) {
  const { recipients, templates, label: groupLabel } = group;
  const [recipientId, setRecipientId] = useState<string | null>(null);
  const [dropOpen, setDropOpen] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [bodyHtml, setBodyHtml] = useState(
    `<p>Dear [Recipient Name],</p><p>Replace this text with your custom message.</p><p>Best regards,<br>The Festival Team</p>`,
  );
  const [view, setView] = useState<"split" | "editor" | "preview">("split");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [emailFilter, setEmailFilter] = useState("All");
  const [emailSearch, setEmailSearch] = useState("");
  const [projectAssignment, setProjectAssignment] = useState<string[]>([]);

  const applyTemplate = (t: Template) => {
    setActiveTemplate(t.id);
    setSubject(t.subject);
    setBodyHtml(t.bodyHtml);
  };

  const selectRecipient = (id: string) => {
    setRecipientId(id);
    setDropOpen(false);
    const single = recipients.find((r) => r.id === id);
    setProjectAssignment(single?.assignedProjects ?? []);
  };

  const toggleProject = (p: string) => {
    setProjectAssignment((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const selectedRecipient = recipients.find((r) => r.id === recipientId);
  const sendTo = recipientId === null ? `All ${groupLabel}` : selectedRecipient?.name ?? "Unavailable recipient";

  const handleSend = async () => {
    if (!subject.trim() || sending) return;
    if (recipientId !== null && (!selectedRecipient || selectedRecipient.status === "suspended")) {
      setSendError("Choose an available recipient.");
      return;
    }
    setSending(true);
    setSendError(null);
    try {
      const res = await fetch("/api/v1/organizer/team-emails/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupType: group.groupType,
          roleId: group.roleId,
          recipientMode: selectedRecipient ? "single" : "all",
          recipientId: selectedRecipient?.id,
          subject,
          bodyHtml,
          projectAssignment,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSendError(json.error?.message ?? "Failed to send the email. Please try again.");
        return;
      }
      setSent(true);
      onSent();
      setTimeout(() => setSent(false), 2500);
    } catch {
      setSendError("Delivery could not be confirmed. Check sent history before retrying.");
    } finally {
      setSending(false);
    }
  };

  const filteredEmails = sentLog.filter((e) => {
    const matchFilter = emailFilter === "All" || e.toLabel === emailFilter;
    const matchSearch =
      e.subject.toLowerCase().includes(emailSearch.toLowerCase()) ||
      e.toLabel.toLowerCase().includes(emailSearch.toLowerCase());
    return matchFilter && matchSearch;
  });

  return (
    <div className="flex flex-col">
      {/* Recipient, Subject & Quick-Start Templates */}
      <div className="px-4 sm:px-5 py-4 border-b border-slate-100 dark:border-white/10 bg-white/70 dark:bg-slate-950/50 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="min-w-0">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1.5">
              Send To
            </span>
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropOpen((o) => !o)}
                className="w-full text-left flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50/90 dark:bg-slate-900/70 text-sm font-bold text-slate-800 dark:text-white hover:border-violet-500/40 transition-all cursor-pointer"
              >
                <span className="truncate">{sendTo}</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${dropOpen ? "rotate-180" : ""}`} />
              </button>
              {dropOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setDropOpen(false)} />
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[240px] rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 shadow-2xl z-40 overflow-hidden max-h-64 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setRecipientId(null);
                        setDropOpen(false);
                        setProjectAssignment([]);
                      }}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-bold transition-colors cursor-pointer ${
                        recipientId === null
                          ? "bg-violet-600 text-white"
                          : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5"
                      }`}
                    >
                      <span>All {groupLabel}</span>
                      <span className={`text-xs ${recipientId === null ? "text-white/80" : "text-slate-400"}`}>
                        {recipients.length}
                      </span>
                    </button>
                    {recipients.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => selectRecipient(r.id)}
                        disabled={r.status === "suspended"}
                        className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm font-bold transition-colors disabled:opacity-40 cursor-pointer ${
                          recipientId === r.id
                            ? "bg-violet-600 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
                        }`}
                      >
                        <span className="min-w-0 truncate text-left">
                          {r.name} · <span className="font-normal opacity-80">{r.email}</span>
                          {r.status === "suspended" ? " (suspended)" : r.status === "invited" ? " (pending)" : ""}
                        </span>
                        <span className={`text-[10px] font-semibold shrink-0 ${recipientId === r.id ? "text-white/80" : "text-slate-400"}`}>
                          {r.role}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1.5">
              Subject
            </span>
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

        {/* Judge Project Assignment */}
        {group.groupType === "judges" && (
          <div className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] p-3">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1.5">
              Project Assignment{" "}
              {selectedRecipient?.assignedProjects && (
                <span className="normal-case font-semibold text-slate-400">
                  — scoped to {selectedRecipient.name}&apos;s assigned projects
                </span>
              )}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(selectedRecipient?.assignedProjects?.length ? selectedRecipient.assignedProjects : []).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => toggleProject(p)}
                  className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                    projectAssignment.includes(p)
                      ? "bg-emerald-500 border-emerald-500 text-white shadow-sm"
                      : "border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:border-emerald-500/40"
                  }`}
                >
                  {p}
                </button>
              ))}
              {!selectedRecipient && (
                <p className="text-[11px] text-slate-400">
                  Pick a single judge above to scope this email to their assigned projects.
                </p>
              )}
              {selectedRecipient && !selectedRecipient.assignedProjects?.length && (
                <p className="text-[11px] text-slate-400">This judge has no assigned projects yet.</p>
              )}
            </div>
          </div>
        )}

        {/* Quick-Start Template Cards */}
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black text-violet-600 dark:text-violet-300 uppercase tracking-wider mb-2">
            <Sparkles className="w-3 h-3" />
            Quick-Start Templates
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {templates.map((t) => {
              const isSelected = activeTemplate === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyTemplate(t)}
                  className={`text-left rounded-xl p-3 border transition-all cursor-pointer min-w-0 ${
                    isSelected
                      ? "bg-gradient-to-br from-violet-600/20 to-fuchsia-600/10 border-violet-500/60 shadow-md shadow-violet-500/10"
                      : "bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/80 dark:border-white/10 hover:border-violet-500/35"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-900 dark:text-white truncate">{t.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-violet-500 shrink-0" />}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-1">
                    {t.subject}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* View + Send bar — manual send only */}
      <div className="flex flex-wrap items-center gap-3 px-4 sm:px-5 py-2.5 border-b border-slate-100 dark:border-white/10 bg-slate-50/60 dark:bg-slate-900/30">
        <span className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
          <span className="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0" />
          Manual send only — reviewed before delivery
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
            <RichEmailEditor value={bodyHtml} onChange={setBodyHtml} variables={VARIABLES} />
          </div>
        )}
        {(view === "split" || view === "preview") && (
          <div className="bg-slate-50/60 dark:bg-slate-900/30 p-3 sm:p-5 overflow-y-auto">
            <EmailPreview
              reason={EMAIL_REASON.team}
              subject={subject}
              bodyHtml={bodyHtml}
              festivalName={festivalName}
              recipient={selectedRecipient}
            />
          </div>
        )}
      </div>

      {/* Previous Emails */}
      <div className="px-4 sm:px-5 py-5 border-t border-slate-100 dark:border-white/10 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider">
            Previously Sent to {groupLabel} ({filteredEmails.length})
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 sm:flex-none">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={emailSearch}
                onChange={(e) => setEmailSearch(e.target.value)}
                placeholder="Search…"
                className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary w-full sm:w-40"
              />
            </div>
            <select
              value={emailFilter}
              onChange={(e) => setEmailFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary"
            >
              {["All", `All ${groupLabel}`, ...recipients.map((r) => r.name)].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="space-y-2">
          {filteredEmails.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/10 py-8 text-center">
              <Mail className="w-6 h-6 text-slate-400 mx-auto mb-1.5 opacity-60" />
              <p className="text-xs font-semibold text-slate-400">No emails sent to this group yet.</p>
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
                <span className="px-2.5 py-0.5 bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/25 text-[10px] font-bold rounded-full shrink-0">
                  Sent
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Page ────────────────────────────────────────────────── */
export default function OrgJudgesStaffEmailPanel() {
  const [data, setData] = useState<RecipientsData | null>(null);
  const [log, setLog] = useState<SentEmailLogRow[]>([]);
  const [groupId, setGroupId] = useState<string>("judges");
  const [roleFilter, setRoleFilter] = useState<string>("All");

  const { loading, failed: loadFailed, reload: loadAll } = usePanelRequest("mount", async (signal) => {
    const [recipientsRes, logRes] = await Promise.all([
      fetch("/api/v1/organizer/team-emails/recipients", { signal }),
      fetch("/api/v1/organizer/team-emails/log", { signal }),
    ]);
    const recipientsJson = await recipientsRes.json().catch(() => ({ data: null }));
    const logJson = await logRes.json().catch(() => ({ data: [] }));
    if (!recipientsRes.ok || !logRes.ok) throw new Error("Dashboard data unavailable");
    if (signal.aborted) return;
    setData(recipientsJson.data ?? null);
    setLog(logJson.data ?? []);
  });

  if (loadFailed) {
    return (
      <div role="alert" className="glass rounded-2xl p-6 flex flex-wrap items-center gap-3 border border-rose-500/20">
        <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
        <span className="text-sm text-slate-700 dark:text-slate-200">Unable to load recipients.</span>
        <button type="button" className="font-bold text-sm underline text-violet-500 cursor-pointer" onClick={loadAll}>
          Try again
        </button>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <PanelLoadingState
        label="Loading User Email Setup…"
        subtitle="Gathering judges, team members, and email templates"
        rows={4}
      />
    );
  }

  const groups: Group[] = [
    {
      id: "judges",
      groupType: "judges",
      label: "Jury & Judges",
      desc: "Send invitations, reminders, and thank-you notes to your judging panel",
      recipients: data.judges,
      templates: JUDGE_TEMPLATES,
      icon: <Award className="w-5 h-5" />,
      activeBorder: "border-violet-500/60 shadow-lg shadow-violet-500/15 bg-gradient-to-br from-violet-500/15 via-fuchsia-500/5 to-transparent",
      idleBorder: "border-slate-200/70 dark:border-white/10 hover:border-violet-500/35",
      iconActive: "bg-violet-600 text-white",
      iconIdle: "bg-violet-500/10 text-violet-600 dark:text-violet-300",
    },
    ...data.roleGroups.map((rg) => ({
      id: rg.roleId,
      groupType: "role" as const,
      roleId: rg.roleId,
      label: rg.roleName,
      desc: `Send invitations and updates to your ${rg.roleName.toLowerCase()} team`,
      recipients: rg.recipients,
      templates: roleTemplates(rg.roleName, rg.roleId),
      icon: <Users className="w-5 h-5" />,
      activeBorder: "border-sky-500/60 shadow-lg shadow-sky-500/15 bg-gradient-to-br from-sky-500/15 via-violet-500/5 to-transparent",
      idleBorder: "border-slate-200/70 dark:border-white/10 hover:border-sky-500/35",
      iconActive: "bg-sky-600 text-white",
      iconIdle: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
    })),
  ];

  const filterOptions = ["All", ...groups.map((g) => g.label)];
  const visibleGroups = roleFilter === "All" ? groups : groups.filter((g) => g.label === roleFilter);
  const activeGroup = groups.find((g) => g.id === groupId) ?? groups[0];
  const allTemplatesCount = groups.reduce((acc, g) => acc + g.templates.length, 0);
  const totalEmployees = groups.filter((g) => g.groupType === "role").reduce((acc, g) => acc + g.recipients.length, 0);

  const hasAnyTeam = data.judges.length > 0 || data.roleGroups.length > 0;

  return (
    <div className="space-y-5 pb-6">
      {/* Studio Hero Header */}
      <div className="glass rounded-2xl p-5 sm:p-6 border border-slate-200/70 dark:border-white/10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #38bdf8 0%, #7c3aed 55%, transparent 75%)" }}
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-300 text-[10px] font-black uppercase tracking-widest mb-2">
              <Sparkles className="w-3 h-3" />
              Team &amp; Jury Communications
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              User Email Setup
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              Send personalized messages to judges and staff grouped by role. Start from ready-made templates and review every email live before sending.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300 text-xs font-bold self-start sm:self-center shrink-0">
            <UserCheck className="w-3.5 h-3.5" />
            {data.judges.length + totalEmployees} {data.judges.length + totalEmployees === 1 ? "Contact" : "Contacts"}
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <EmailKpiGrid
        items={[
          { label: "Judges", value: data.judges.length, tone: "violet", icon: <Award className="w-4 h-4" /> },
          { label: "Team Members", value: totalEmployees, tone: "sky", icon: <Users className="w-4 h-4" /> },
          { label: "Templates", value: allTemplatesCount, tone: "emerald", icon: <FileText className="w-4 h-4" /> },
          { label: "Emails Sent", value: log.length, tone: "amber", icon: <Send className="w-4 h-4" /> },
        ]}
      />

      {!hasAnyTeam ? (
        <div className="glass rounded-2xl border border-slate-200/70 dark:border-white/10 p-10 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/15 text-violet-500 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <p className="text-sm font-black text-slate-800 dark:text-white">No judges or team members yet</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Add judges from Manage Judges, and add team members with a role in Team &amp; Roles — they&apos;ll appear here automatically as groups you can email.
          </p>
        </div>
      ) : (
        <>
          {/* Role Filter Pills */}
          <div className="flex gap-1.5 flex-wrap">
            {filterOptions.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setRoleFilter(f)}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  roleFilter === f
                    ? "bg-violet-500/15 text-violet-700 dark:text-violet-200 border-violet-500/40"
                    : "border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:border-violet-500/30"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Group Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleGroups.map((g) => {
              const isActive = groupId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGroupId(g.id)}
                  className={`glass relative flex items-start gap-3 p-4 sm:p-5 rounded-2xl border text-left transition-all cursor-pointer w-full min-w-0 ${
                    isActive ? g.activeBorder : g.idleBorder
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${isActive ? g.iconActive : g.iconIdle}`}>
                    {g.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-black text-slate-900 dark:text-white truncate">{g.label}</p>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                        {g.recipients.length}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 mt-1">
                      {g.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Workspace */}
          {activeGroup.recipients.length === 0 ? (
            <div className="glass rounded-2xl border border-slate-200/70 dark:border-white/10 p-10 text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-sky-500/10 text-sky-500 flex items-center justify-center mx-auto">
                <Mail className="w-5 h-5" />
              </div>
              <p className="text-sm font-black text-slate-800 dark:text-white">No one in {activeGroup.label} yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeGroup.groupType === "judges"
                  ? "Invite judges from Manage Judges to email them here."
                  : "Add a team member with this role in Team & Roles to email them here."}
              </p>
            </div>
          ) : (
            <div className="glass rounded-2xl overflow-hidden border border-slate-200/70 dark:border-white/10">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
                <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                  Email {activeGroup.label}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Pick a quick-start template, customize the message with personalization tokens, and send to one recipient or the whole group.
                </p>
              </div>
              <ComposeWorkspace
                key={activeGroup.id}
                group={activeGroup}
                festivalName={data.festivalName ?? "your festival"}
                sentLog={log.filter((e) => e.groupKey === activeGroup.id)}
                onSent={loadAll}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
