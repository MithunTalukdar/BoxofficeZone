"use client";

import { useEffect, useState } from "react";

const NOTIFICATION_TYPES = [
  { key: "new_submissions", label: "New Project Submissions", desc: "Get notified immediately when a creator or submitter submits their project to your festival." },
  { key: "judge_reviews", label: "Judge Evaluation Completed", desc: "Receive email notification when an invited judge completes a scorecard review." },
  { key: "ticket_sales", label: "Ticket Sales & Orders", desc: "Alerts for ticket purchases, refunds, and seating registrations." },
  { key: "payouts", label: "Payout Confirmations", desc: "Get notified when payout transfers are completed or statements are ready." },
  { key: "submission_status", label: "Submission Status Changes", desc: "When you update a submission status (accepted, rejected, shortlisted) — confirmation copy sent to you." },
  { key: "deadline_reminders", label: "Deadline Reminders", desc: "Receive email reminders 3 days prior to each of your entry deadlines." },
  { key: "results_published", label: "Results Published", desc: "Confirmation when festival results are successfully published." },
  { key: "discount_codes", label: "Discount & Waiver Activity", desc: "When a discount or waiver code is redeemed by a creator or submitter." },
  { key: "system_alerts", label: "Account & Security Alerts", desc: "Login notifications, password change verifications, and key developer token updates." },
  { key: "verification_status", label: "Festival Verification, Open & Closed", desc: "Get notified (inbox and email) when your organizer profile or festival is verified or approved, when your festival opens for submissions, and when it closes." },
  { key: "marketing", label: "Organizer News & Tips", desc: "Tips on getting more submissions, promotional pricing, and platform updates." },
  { key: "api_webhooks", label: "Webhooks", desc: "When a dashboard connection fails or has problems." },
  { key: "integration", label: "Integration Update", desc: "When a tracking integration is connected, removed, or fails to sync." },
  { key: "withdrawn_notification", label: "Withdrawn Notification", desc: "Receive an email each time a submitter withdraws a submission." },
  { key: "featured_projects", label: "Featured Projects", desc: "Receive emails highlighting featured projects currently submitting to festivals." },
  { key: "now_submitting", label: "Now Submitting", desc: "A once weekly or monthly email highlighting any projects currently submitting to festivals." },
  { key: "testimonials_update", label: "Review & Rating", desc: "Receive an email when a creator gives any review and rating for your festival." },
  { key: "news_update", label: "Articles Update", desc: "Receive an email when system or super admin publishes a new article." },
  { key: "marketing_plans_update", label: "Marketing Plans Update", desc: "Receive an email when a purchased plan is coming to an end within the next 1 month, 15 days, 7 days, 3 days, or today." },
  { key: "download_request", label: "Download Request", desc: "Receive an email when a creator accepts a festival request to download their project." },
  { key: "system_message_update", label: "System Message Update", desc: "Receive an email when system or super admin updates any news, warning, alert, or support news." },
];

const ALL_ON = () => Object.fromEntries(NOTIFICATION_TYPES.map(n => [n.key, true]));

export default function OrgNotificationsPanel() {
  const [email, setEmail] = useState("");
  const [savedEmail, setSavedEmail] = useState("");
  const [enabled, setEnabled] = useState<Record<string, boolean>>(ALL_ON);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");

  const loadPrefs = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/notification-preferences?audience=organizer")
      .then(async (r) => {
        const res = await r.json().catch(() => null);
        if (!r.ok) throw new Error(res?.error?.message ?? "Couldn't load notification preferences.");
        if (!res?.data) return;
        const disabled: string[] = res.data.disabledCategories ?? [];
        setEnabled({ ...ALL_ON(), ...Object.fromEntries(disabled.map(k => [k, false])) });
        setEmail(res.data.notifyEmail ?? "");
        setSavedEmail(res.data.notifyEmail ?? "");
      })
      .catch((err) => {
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load notification preferences. Please retry before saving.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(loadPrefs, 0);
    return () => clearTimeout(t);
  }, []);

  const handleSave = () => {
    if (loading || loadError) return;
    setSaving(true);
    setSaveError("");
    fetch("/api/v1/notification-preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        audience: "organizer",
        disabledCategories: NOTIFICATION_TYPES.filter(n => !enabled[n.key]).map(n => n.key),
        notifyEmail: email,
      }),
    })
      .then(async (r) => {
        if (r.ok) {
          setSavedEmail(email);
          setSaved(true);
          setTimeout(() => setSaved(false), 2500);
          return;
        }
        const json = await r.json().catch(() => null);
        setSaveError(json?.error?.message ?? "Couldn't save notification preferences. Please try again.");
      })
      .catch(() => {
        setSaveError("Couldn't reach the server to save notification preferences.");
      })
      .finally(() => setSaving(false));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Notifications</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Configure how and when you receive email notifications.</p>
      </div>

      {loadError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/70 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <span className="font-semibold">{loadError}</span>
          <button type="button" onClick={loadPrefs} className="px-3 py-1 rounded-lg border border-red-200 dark:border-red-800 font-bold hover:bg-red-100/60 dark:hover:bg-red-900/30 shrink-0">Retry</button>
        </div>
      )}
      {saveError && (
        <p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-lg px-4 py-2.5">{saveError}</p>
      )}

      {/* Email Setup */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-800 dark:text-white">Email Address for Notifications</h2>
            {savedEmail && <p className="text-xs text-green-600 mt-0.5">Currently sending to: {savedEmail}</p>}
          </div>
        </div>
        <div className="flex gap-3">
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="your@email.com"
            className="flex-1 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <button onClick={handleSave} disabled={saving || loading || !!loadError} className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all disabled:opacity-60 ${saved ? "bg-green-500 text-white" : "bg-primary hover:bg-primary/90 text-white"}`}>
            {saved ? "Saved!" : saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      {/* Notification Types */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 space-y-1">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-800 dark:text-white">Notification Types</h2>
          <div className="flex gap-2">
            <button onClick={() => setEnabled(Object.fromEntries(NOTIFICATION_TYPES.map(n => [n.key, true])))} className="text-xs font-semibold text-accent hover:underline">Enable All</button>
            <span className="text-slate-300">|</span>
            <button onClick={() => setEnabled(Object.fromEntries(NOTIFICATION_TYPES.map(n => [n.key, false])))} className="text-xs font-semibold text-slate-500 hover:underline">Disable All</button>
          </div>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {NOTIFICATION_TYPES.map(n => (
            <div key={n.key} className="flex items-center justify-between py-3.5 gap-4">
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-800 dark:text-white">{n.label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{n.desc}</p>
              </div>
              <button
                onClick={() => setEnabled(prev => ({ ...prev, [n.key]: !prev[n.key] }))}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${enabled[n.key] ? "bg-primary" : "bg-slate-200 dark:bg-slate-700"}`}
              >
                <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${enabled[n.key] ? "translate-x-4" : "translate-x-0"}`} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave} disabled={saving} className={`px-8 py-3 rounded-xl text-sm font-bold transition-all disabled:opacity-60 ${saved ? "bg-green-500 text-white" : "bg-primary hover:bg-primary/90 text-white"}`}>
          {saved ? "Preferences Saved!" : saving ? "Saving…" : "Save Preferences"}
        </button>
      </div>
    </div>
  );
}
