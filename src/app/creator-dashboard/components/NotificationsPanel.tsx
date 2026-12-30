"use client";

import { useEffect, useState } from "react";

const NOTIFICATION_TYPES = [
  { key: "submission_status", label: "Submission Status Updates", desc: "Get notified when your submission status changes (accepted, rejected, shortlisted)." },
  { key: "project_updates", label: "Project Updates", desc: "Receive updates about projects you follow or have submitted to." },
  { key: "laurels", label: "Laurels & Awards", desc: "Be notified when you receive a laurel or award." },
  { key: "marketing", label: "Marketing & Promotions", desc: "Offers, discounts and platform news." },
  { key: "results", label: "Results & Certificates", desc: "Notifications when festival results are announced." },
  { key: "tickets", label: "Ticket Purchases", desc: "Confirmation and updates for ticket purchases." },
  { key: "account", label: "Account Activity", desc: "Login alerts, password changes, and security updates." },
  { key: "verification_status", label: "Verification Status", desc: "Get notified (inbox and email) when your creator profile verification is approved." },
  { key: "featured_festivals", label: "Featured Festivals", desc: "Upcoming, ongoing and sponsored festivals you may like." },
  { key: "judging_status", label: "Judging Status Updates", desc: "When a festival updates your project's judging status." },
  { key: "wishlist", label: "Wishlist & Recommendations", desc: "When a watchlisted festival opens entries or a deadline nears." },
  { key: "invitations", label: "Invitation to Submit", desc: "Direct invitations to submit from festivals." },
  { key: "marketing_invitations", label: "Marketing Invitations", desc: "Festival invitations discovered via marketing services." },
  { key: "festival_reviews", label: "Festival Reviews", desc: "When you're eligible to leave feedback for festivals entered." },
  { key: "weekly_digest", label: "This Week in Festivals", desc: "Weekly email with upcoming deadlines and newly opened calls." },
  { key: "cart_abandonment", label: "Cart Reminders", desc: "Reminder if a festival stays in your cart without submission." },
  { key: "new_features", label: "New Features & Launches", desc: "Platform updates about new features and launches." },
  { key: "testimonials", label: "Review Replies", desc: "When a festival replies to your reviews and ratings." },
  { key: "news", label: "News Updates", desc: "Receive an email when a news item is published on the platform." },
  { key: "marketing_plans", label: "Marketing Plans Update", desc: "Receive an email when a purchased plan is coming to an end — alerts sent at 1 month, 15 days, 7 days, 3 days, and on the final day." },
  { key: "download_requests", label: "Download Requests", desc: "Receive an email when a creator accepts a festival's request to download their project and shares the password with the festival." },
  { key: "file_password_request", label: "File Password Requests", desc: "Receive an email when a festival requests the password to your privately-shared project file." },
  { key: "system_messages", label: "System Messages", desc: "Receive an email when the system or a Super Admin publishes any news, warning, alert, or support update." },
  { key: "api_webhooks", label: "Webhooks Update", desc: "Receive an email when a dashboard connection fails or encounters problems — follow-up alert sent after 24 hours if the issue persists." },
  { key: "integration", label: "Integration Update", desc: "Receive an email when a tracking integration is connected, removed, or fails to sync." },
];

const ALL_ON = () => Object.fromEntries(NOTIFICATION_TYPES.map(n => [n.key, true]));

export default function NotificationsPanel() {
  const [email, setEmail] = useState("");
  const [savedEmail, setSavedEmail] = useState("");
  const [enabled, setEnabled] = useState<Record<string, boolean>>(ALL_ON);
  const [frequency, setFrequency] = useState<"instant" | "daily" | "weekly">("instant");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");

  const loadPrefs = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/notification-preferences?audience=creator")
      .then(async (r) => {
        const res = await r.json().catch(() => null);
        if (!r.ok) throw new Error(res?.error?.message ?? "Couldn't load notification preferences.");
        if (!res?.data) return;
        const disabled: string[] = res.data.disabledCategories ?? [];
        setEnabled({ ...ALL_ON(), ...Object.fromEntries(disabled.map(k => [k, false])) });
        setEmail(res.data.notifyEmail ?? "");
        setSavedEmail(res.data.notifyEmail ?? "");
        if (res.data.digestFrequency) setFrequency(res.data.digestFrequency);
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
        audience: "creator",
        disabledCategories: NOTIFICATION_TYPES.filter(n => !enabled[n.key]).map(n => n.key),
        notifyEmail: email,
        digestFrequency: frequency,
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
