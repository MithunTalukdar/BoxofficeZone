"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalVoteWatch";

type Submission = {
  id: string;
  project: string;
  projectImage: string | null;
  projectType: string | null;
  category: string;
  creator: string;
};

type VoteData = {
  festival: { name: string; coverImage: string | null; logo: string | null; votingStartAt: string | null; votingEndAt: string | null };
  buyerName: string;
  votedSubmissionId: string | null;
  submissions: Submission[];
};

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function IconSpinner() {
  return (
    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

export default function VoteClient({
  slug,
  ticketId,
  fallbackFestival,
}: {
  slug: string;
  ticketId: string;
  fallbackFestival: { name: string; coverImage: string | null; logo: string | null };
}) {
  const t = usePageDict(pageDictionaries).vote;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<VoteData | null>(null);
  const [votingSubmissionId, setVotingSubmissionId] = useState<string | null>(null);
  const [voteError, setVoteError] = useState("");

  useEffect(() => {
    fetch(`/api/v1/festivals/${slug}/vote/${ticketId}`)
      .then((r) => r.json().then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (ok) setData(json.data);
        else setError(json.error?.message ?? t.errors.invalidLink);
      })
      .catch(() => setError(t.errors.generic))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, ticketId]);

  const castVote = async (submissionId: string) => {
    if (!data || data.votedSubmissionId || votingSubmissionId) return;
    setVotingSubmissionId(submissionId);
    setVoteError("");
    try {
      const res = await fetch(`/api/v1/festivals/${slug}/vote/${ticketId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId }),
      });
      const json = await res.json();
      if (res.ok) {
        setData((prev) => (prev ? { ...prev, votedSubmissionId: json.data.votedSubmissionId } : prev));
      } else {
        setVoteError(json.error?.message ?? t.errors.castFailed);
      }
    } catch {
      setVoteError(t.errors.castFailed);
    } finally {
      setVotingSubmissionId(null);
    }
  };

  const festival = data?.festival ?? fallbackFestival;
  const now = new Date();
  const startsAt = data?.festival.votingStartAt ? new Date(data.festival.votingStartAt) : null;
  const endsAt = data?.festival.votingEndAt ? new Date(data.festival.votingEndAt) : null;
  const notStarted = !!data && (!startsAt || now < startsAt);
  const closed = !!data && !notStarted && !!endsAt && now > endsAt;
  const open = !!data && !notStarted && !closed;

  return (
    <>
      <Navbar />
      <main className="order-page min-h-screen bg-white dark:bg-black pt-[76px]">
        {festival.coverImage && <div className="relative w-full h-40 sm:h-56 bg-slate-900">
          {festival.coverImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={festival.coverImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-70" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        </div>}

        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="flex items-end gap-4 pt-5 mb-6">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden shrink-0">
              {festival.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={festival.logo} alt={festival.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-violet-100 text-violet-800 text-2xl font-bold">{festival.name.slice(0, 1)}</div>
              )}
            </div>
            <div className="pb-1">
              <p className="text-xs font-bold text-accent uppercase tracking-widest mb-0.5">{t.eyebrow}</p>
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{festival.name}</h1>
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-slate-100 dark:border-slate-800 py-16 text-center">
              <IconSpinner />
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-16 text-center px-6">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{error}</p>
            </div>
          ) : notStarted ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-16 text-center px-6">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{t.notStarted.title}</p>
              <p className="text-xs text-slate-400 mt-1.5">
                {startsAt ? t.notStarted.startsAt.replace("{date}", formatDateTime(startsAt.toISOString())) : t.notStarted.noWindow}
              </p>
            </div>
          ) : closed ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-16 text-center px-6">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{t.closed.title}</p>
              <p className="text-xs text-slate-400 mt-1.5 mb-5">{t.closed.subtitle}</p>
              <Link
                href={`/festivals/${slug}/vote-results`}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black text-white shadow-md transition-all"
                style={{ background: "linear-gradient(135deg, var(--brand), #5522ad)" }}
              >
                {t.closed.viewResult}
              </Link>
            </div>
          ) : open && data ? (
            <div className="pb-16">
              <div className="flex items-center justify-between gap-3 mb-4">
                <p className="text-xs text-slate-400">
                  {data.votedSubmissionId ? t.open.yourVote : t.open.pickFavorite}
                </p>
                {endsAt && <p className="text-[11px] font-bold text-slate-400 shrink-0">{t.open.closes.replace("{date}", formatDateTime(endsAt.toISOString()))}</p>}
              </div>

              {voteError && <p className="text-xs text-red-500 mb-3">{voteError}</p>}

              <div className="grid sm:grid-cols-2 gap-3">
                {data.submissions.map((s) => {
                  const voted = data.votedSubmissionId === s.id;
                  const busy = votingSubmissionId === s.id;
                  return (
                    <div
                      key={s.id}
                      className={`rounded-xl border p-3.5 flex gap-3 transition-all ${
                        voted ? "border-[#1cac78] bg-[#1cac78]/5" : "border-slate-100 dark:border-slate-800/60"
                      }`}
                    >
                      <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800">
                        {s.projectImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={s.projectImage} alt={s.project} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-violet-700 dark:text-violet-200 font-bold">{s.project.slice(0, 1)}</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{s.project}</p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                            {s.category}
                            {s.projectType ? ` · ${s.projectType}` : ""}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">{t.open.byCreator.replace("{name}", s.creator)}</p>
                        </div>
                        <button
                          onClick={() => castVote(s.id)}
                          disabled={!!data.votedSubmissionId || !!votingSubmissionId}
                          className={`mt-2 self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-black transition-all disabled:cursor-not-allowed ${
                            voted
                              ? "bg-[#1cac78]/10 text-[#1cac78]"
                              : "bg-primary/10 text-accent hover:bg-primary/20 disabled:opacity-60"
                          }`}
                        >
                          {busy ? <IconSpinner /> : voted ? <IconCheck /> : null}
                          {voted ? t.open.yourVote : busy ? t.open.voting : t.open.vote}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {data.submissions.length === 0 && (
                <div className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  <p className="text-xs text-slate-400">{t.open.noSubmissions}</p>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </main>
      <Footer />
    </>
  );
}
