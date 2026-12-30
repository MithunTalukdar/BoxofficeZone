"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

function IconTrophy() {
  return (
    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8m-4-4v4M7 4h10v3a5 5 0 01-10 0V4zM7 5H4a2 2 0 002 2v0m11-2h3a2 2 0 01-2 2v0" />
    </svg>
  );
}

function IconSpinner() {
  return (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function FestivalVotingResult({ fest, compact = false }: { fest: Festival; compact?: boolean }) {
  const t = usePageDict(pageDictionaries).votingResult;
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [ticketRef, setTicketRef] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  if (!fest.votingStartAt) return null;

  const now = new Date();
  const startsAt = new Date(fest.votingStartAt);
  const endsAt = fest.votingEndAt ? new Date(fest.votingEndAt) : null;
  const notStarted = now < startsAt;
  const closed = !notStarted && !!endsAt && now > endsAt;
  const open = !notStarted && !closed;

  const handleCheckTicket = async () => {
    if (!ticketRef.trim()) return;
    setChecking(true);
    setError("");
    try {
      const res = await fetch(`/api/v1/festivals/${fest.slug}/vote/${ticketRef.trim().toUpperCase()}`);
      if (res.ok) {
        router.push(`/festivals/${fest.slug}/vote/${ticketRef.trim().toUpperCase()}`);
      } else {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? t.errorCouldntVerify);
      }
    } catch {
      setError(t.errorGeneric);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div>
      {compact ? (
        <h2 className="font-sans tracking-tight text-base text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <IconTrophy /> <span>{t.title}</span>
        </h2>
      ) : (
        <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white mb-2 flex items-center gap-2.5">
          <IconTrophy /> <span>{t.title}</span>
        </h2>
      )}

      <div className={`${compact ? "" : "max-w-xl"} rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xl p-5`}>
        {notStarted ? (
          <>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{t.notStartedTitle}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">{t.startsOn.replace("{date}", formatDateTime(fest.votingStartAt))}</p>
          </>
        ) : open ? (
          <>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{t.openTitle}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 mb-4">
              {endsAt ? t.castBefore.replace("{date}", formatDateTime(fest.votingEndAt!)) : t.castVote}
            </p>
            <button
              onClick={() => setModalOpen(true)}
              className="btn-red inline-flex items-center justify-center gap-2 rounded-lg font-bold text-white shadow-lg transition-all px-5 py-2.5 text-sm"
            >
              {t.voteHere}
            </button>
          </>
        ) : (
          <>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{t.closedTitle}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 mb-4">{t.seeResults}</p>
            <Link
              href={`/festivals/${fest.slug}/vote-results`}
              className="btn-red inline-flex items-center justify-center gap-2 rounded-lg font-bold text-white shadow-lg transition-all px-5 py-2.5 text-sm"
            >
              {t.viewResult}
            </Link>
          </>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => !checking && setModalOpen(false)} />

          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-6 pt-6 pb-2 text-center">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-accent flex items-center justify-center mx-auto mb-3">
                <IconTrophy />
              </div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">{t.modalTitle}</h2>
              <p className="text-xs text-slate-400 mt-1">{t.modalSubtitle}</p>
            </div>

            <div className="px-6 py-4 space-y-3">
              <input
                type="text"
                value={ticketRef}
                onChange={(e) => setTicketRef(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === "Enter" && handleCheckTicket()}
                placeholder={t.ticketPlaceholder}
                autoFocus
                className="w-full text-center tracking-widest font-mono font-bold bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-3 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 placeholder:tracking-normal placeholder:font-normal focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
              />
              {error && <p className="text-xs text-red-500 text-center">{error}</p>}
            </div>

            <div className="px-6 pb-6 flex gap-2">
              <button
                onClick={() => setModalOpen(false)}
                disabled={checking}
                className="flex-1 inline-flex items-center justify-center px-4 py-3 rounded-xl text-sm font-black text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 disabled:opacity-60"
              >
                {t.cancel}
              </button>
              <button
                onClick={handleCheckTicket}
                disabled={!ticketRef.trim() || checking}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-black text-white shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ background: "linear-gradient(135deg, var(--brand), #5522ad)" }}
              >
                {checking ? (<><IconSpinner /> {t.checking}</>) : t.continue}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
