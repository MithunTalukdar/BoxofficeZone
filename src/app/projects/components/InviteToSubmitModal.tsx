"use client";

import { useEffect, useState } from "react";
import { useUser } from "@/context/UserContext";
import AuthModal from "@/components/AuthModal";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/projectsListing";

type OwnFestival = { id: string; name: string; slug: string };
type InviteQuota =
  | { allowed: false; planId: "free" }
  | { allowed: true; planId: "pro" | "premium"; billing: "monthly" | "annual"; used: number; limit: number };

function IconSend() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

export default function InviteToSubmitModal(props: Parameters<typeof OpenDialog>[0]) {
  return props.open ? <OpenDialog key={props.projectId} {...props} /> : null;
}

function OpenDialog({
  open,
  onClose,
  projectId,
  projectTitle,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  projectTitle: string;
}) {
  const { user } = useUser() as { user: { role?: string } | null };
  const isOrganizer = user?.role === "organizer";
  const t = usePageDict(pageDictionaries).inviteModal;

  const [festival, setFestival] = useState<OwnFestival | null>(null);
  const [loadingFestival, setLoadingFestival] = useState(true);
  const [quota, setQuota] = useState<InviteQuota | null>(null);
  const [loadingQuota, setLoadingQuota] = useState(true);
  const [discount, setDiscount] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  // Reset state each time the modal is opened, and fetch the organizer's own
  // festival — this app only ever has one festival per organizer, so there's
  // never a real choice to make here, just a confirmation of which one —
  // plus their Invite to Submit plan/quota (Standard plan can't use this
  // feature at all; Pro/Premium get a usage cap per billing period).
  useEffect(() => {
    if (!open || !isOrganizer) return;

    fetch("/api/v1/organizer/festivals/mine")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setFestival(json?.data ? { id: json.data.id, name: json.data.name, slug: json.data.slug } : null))
      .catch(() => setFestival(null))
      .finally(() => setLoadingFestival(false));

    fetch("/api/v1/organizer/invites")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setQuota(json?.data ?? null))
      .catch(() => setQuota(null))
      .finally(() => setLoadingQuota(false));
  }, [open, isOrganizer]);

  if (!open) return null;

  // Inviting a project to submit is an organiser-only action. Anyone who is not a
  // festival organiser (including logged-out visitors) is routed to sign up as one.
  if (!isOrganizer) {
    return (
      <AuthModal
        isOpen={open}
        onClose={onClose}
        initialMode="signup"
      />
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!festival || !discount) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/v1/organizer/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, discountPercent: Number(discount) }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message ?? t.defaultError);
        return;
      }
      setSent(true);
      setTimeout(onClose, 1400);
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => { e.stopPropagation(); onClose(); }}
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md flex items-center justify-center text-slate-500 hover:text-red transition-colors"
          aria-label={t.close}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {sent ? (
          <div className="py-8 text-center">
            <div className="mx-auto w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mb-4">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">{t.invitationSentTitle}</h3>
            <p className="text-sm text-slate-500 mt-1">
              <span className="font-semibold text-slate-700 dark:text-slate-200">{projectTitle}</span> {t.invitationSentBody}
            </p>
          </div>
        ) : loadingQuota ? (
          <div className="py-8 text-center text-sm text-slate-400">{t.loading}</div>
        ) : quota && !quota.allowed ? (
          <div className="py-6 text-center">
            <div className="mx-auto w-14 h-14 rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center mb-4">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m0-11v6m9 3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">{t.upgradeTitle}</h3>
            <p className="text-sm text-slate-500 mt-1 mb-5">
              {t.upgradeBody} <span className="font-semibold text-slate-700 dark:text-slate-200">{projectTitle}</span> {t.upgradeBodySuffix}
            </p>
            <a
              href="/organizer-dashboard?section=upgrade"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold text-white btn-red shadow-lg transition-all duration-200"
            >
              {t.upgradePlan}
            </a>
          </div>
        ) : quota && quota.allowed && quota.used >= quota.limit ? (
          <div className="py-6 text-center">
            <div className="mx-auto w-14 h-14 rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center mb-4">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m0-11v6m9 3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">{t.limitReachedTitle}</h3>
            <p className="text-sm text-slate-500 mt-1 mb-5">
              {t.limitReachedBody
                .replace("{limit}", String(quota.limit))
                .replace("{plan}", quota.planId === "premium" ? t.premiumPlan : t.proPlan)
                .replace("{period}", quota.billing === "annual" ? t.year : t.month)}
              {quota.planId === "pro" && ` ${t.upgradeToPremiumHint}`}
            </p>
            {quota.planId === "pro" && (
              <a
                href="/organizer-dashboard?section=upgrade"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold text-white btn-red shadow-lg transition-all duration-200"
              >
                {t.upgradeToPremium}
              </a>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-1">{t.inviteToSubmitTitle}</h3>
            <p className="text-xs text-slate-500 mb-5">
              {t.inviteSubtitlePrefix} <span className="font-semibold text-slate-700 dark:text-slate-300">{projectTitle}</span> {t.inviteSubtitleSuffix}
            </p>

            {/* Festival — an organizer only ever has one, so this simply
                confirms which one rather than offering a real choice. */}
            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">{t.festivalLabel}</label>
              <div className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white">
                {loadingFestival ? t.loading : festival ? festival.name : t.noFestivalYet}
              </div>
            </div>

            {/* Discount — percentage only */}
            <div className="mb-6">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">{t.discountLabel}</label>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  placeholder={t.discountPlaceholder}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg py-2.5 pl-3.5 pr-9 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">%</span>
              </div>
            </div>

            {quota?.allowed && (
              <p className="text-[11px] text-slate-400 mb-4">
                {t.quotaUsed
                  .replace("{used}", String(quota.used))
                  .replace("{limit}", String(quota.limit))
                  .replace("{period}", quota.billing === "annual" ? t.year : t.month)}
              </p>
            )}

            {error && (
              <p className="text-xs text-red font-medium mb-4">{error}</p>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold text-white btn-red shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={!festival || !discount || sending}
            >
              <IconSend /> {sending ? t.sending : t.submit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
