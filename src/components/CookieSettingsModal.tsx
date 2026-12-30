"use client";

import { useDialogSurface } from "@/hooks/useDialogSurface";
import { useState, useEffect, useRef } from "react";
import { useCookieConsent } from "@/context/CookieConsentContext";

export default function CookieSettingsModal({ onClose }: { onClose: () => void }) {
  const { analyticsEnabled, setAnalyticsEnabled } = useCookieConsent();
  const [draft, setDraft] = useState(analyticsEnabled);
  const [saved, setSaved] = useState(false);

  const dialog = useDialogSurface(true, onClose, "Cookie settings");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleSave = () => {
    setAnalyticsEnabled(draft);
    setSaved(true);
    timer.current = window.setTimeout(onClose, 700);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" {...dialog} aria-labelledby="cookie-settings-title">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-md max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="orb w-56 h-56 bg-primary -top-20 -right-16 pointer-events-none" style={{ opacity: 0.12 }} />

        <div className="relative flex items-start gap-3 px-6 pt-6 pb-5 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-accent flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-9-9c.34 0 .67.02 1 .06a3 3 0 004.5 3.5c.3.6.5 1.25.5 1.94a3 3 0 003 3 8.96 8.96 0 010 .5z" />
              <circle cx="8.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
              <circle cx="12" cy="15" r="1" fill="currentColor" stroke="none" />
              <circle cx="15.5" cy="9.5" r="1" fill="currentColor" stroke="none" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <h2 id="cookie-settings-title" className="text-base font-black text-slate-900 dark:text-white">Cookie Settings</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              We use cookies to keep the site running and to understand how it&apos;s used. Choose what you&apos;re comfortable with.
            </p>
          </div>
          <button aria-label="Close cookie settings" onClick={onClose} className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-2 space-y-3">
          <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-800/30">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-slate-800 dark:text-white">Necessary</p>
                <span className="text-[9px] font-black uppercase tracking-wide text-slate-400 bg-slate-200/70 dark:bg-slate-700/60 px-1.5 py-0.5 rounded">Always on</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Required for the site to work — remembers your language, theme, and sign-in session. Can&apos;t be turned off.
              </p>
            </div>
            <label className="relative shrink-0 inline-flex items-center mt-0.5 opacity-60 cursor-not-allowed">
              <input type="checkbox" checked disabled className="sr-only peer" />
              <div className="w-10 h-5.5 bg-primary rounded-full" />
              <div className="absolute left-0.5 top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow translate-x-4.5" />
            </label>
          </div>

          <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-800/30">
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800 dark:text-white">Analytics</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Helps us see how visitors use BoxOfficeZone (via Google Analytics) so we can improve the site. On by default — turn off anytime.
              </p>
            </div>
            <label className="relative shrink-0 inline-flex items-center cursor-pointer mt-0.5">
              <input type="checkbox" aria-label="Analytics" disabled={saved} checked={draft} onChange={(e) => setDraft(e.target.checked)} className="sr-only peer" />
              <div className="w-10 h-5.5 bg-slate-200 dark:bg-slate-700 peer-checked:bg-primary rounded-full transition-all peer-focus:ring-2 peer-focus:ring-primary/20" />
              <div className="absolute left-0.5 top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-all peer-checked:translate-x-4.5" />
            </label>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 space-y-2.5">
          <button
            disabled={saved} onClick={handleSave}
            className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all"
          >
            {saved ? "Saved ✓" : "Save Preferences"}
          </button>
          <a href="/terms?tab=cookie-settings" className="block text-center text-[11px] font-semibold text-slate-400 hover:text-accent transition-colors">
            Read our full cookie policy
          </a>
        </div>
      </div>
    </div>
  );
}
