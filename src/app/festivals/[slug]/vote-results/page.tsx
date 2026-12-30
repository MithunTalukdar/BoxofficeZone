import type { Metadata } from "next";
import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { prisma } from "@/lib/auth";
import { FESTIVAL_DIRECT_LINK_VISIBILITY } from "@/lib/server/public-festivals";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isSupportedLocale, pickPageDict } from "@/lib/i18n";
import { pageDictionaries } from "@/lib/i18n/pages/festivalVoteWatch";

async function getFestival(slug: string) {
  return prisma.festival.findFirst({
    where: { slug, visibility: { in: [...FESTIVAL_DIRECT_LINK_VISIBILITY] }, organizer: ACTIVE_ACCOUNT },
    select: { id: true, name: true, coverImage: true, logo: true, votingStartAt: true, votingEndAt: true },
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const festival = await getFestival(slug);
  if (!festival) return {};
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
  const t = pickPageDict(pageDictionaries, locale);
  return { title: `${t.voteResults.meta.title} — ${festival.name} — BoxOfficeZone` };
}

function formatDateTime(d: Date) {
  return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function IconTrophy() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8m-4-4v4M7 4h10v3a5 5 0 01-10 0V4zM7 5H4a2 2 0 002 2v0m11-2h3a2 2 0 01-2 2v0" />
    </svg>
  );
}

export default async function FestivalVoteResultsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const festival = await getFestival(slug);
  if (!festival) notFound();

  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
  const t = pickPageDict(pageDictionaries, locale).voteResults;

  const now = new Date();
  const votingClosed = !!festival.votingEndAt && now > festival.votingEndAt;

  const submissions = votingClosed
    ? await prisma.submission.findMany({
        where: { festivalId: festival.id, isArchived: false, submissionStatus: { not: "Withdrawn" } },
        select: {
          id: true,
          project: { select: { title: true, coverImage: true, projectType: true } },
          creator: { select: { name: true } },
          category: { select: { name: true } },
          _count: { select: { votes: true } },
        },
      })
    : [];

  const ranked = [...submissions].sort((a, b) => b._count.votes - a._count.votes);
  const totalVotes = ranked.reduce((sum, s) => sum + s._count.votes, 0);
  const topVotes = ranked[0]?._count.votes ?? 0;

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-white dark:bg-black pt-[76px]">
        <div className="relative w-full h-40 sm:h-56 bg-slate-900">
          {festival.coverImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={festival.coverImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-70" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        </div>

        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="flex items-end gap-4 pt-5 mb-6">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden shrink-0">
              {festival.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={festival.logo} alt={festival.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300 text-xs font-bold">{t.noLogo}</div>
              )}
            </div>
            <div className="pb-1">
              <p className="text-xs font-bold text-accent uppercase tracking-widest mb-0.5">{t.eyebrow}</p>
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{festival.name}</h1>
            </div>
          </div>

          {!votingClosed ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-16 text-center px-6">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{t.notClosed.title}</p>
              <p className="text-xs text-slate-400 mt-1.5">
                {festival.votingEndAt
                  ? t.notClosed.willPublish.replace("{date}", formatDateTime(festival.votingEndAt))
                  : t.notClosed.noWindow}
              </p>
            </div>
          ) : (
            <div className="pb-16">
              <div className="flex items-center justify-between gap-3 mb-4">
                <p className="text-xs text-slate-400">{t.closedAt.replace("{date}", festival.votingEndAt ? formatDateTime(festival.votingEndAt) : "")}</p>
                <p className="text-[11px] font-bold text-slate-400 shrink-0">
                  {(totalVotes === 1 ? t.votesCastSingular : t.votesCastPlural).replace("{count}", String(totalVotes))}
                </p>
              </div>

              <div className="space-y-2.5">
                {ranked.map((s, i) => {
                  const isWinner = topVotes > 0 && s._count.votes === topVotes;
                  const pct = totalVotes > 0 ? Math.round((s._count.votes / totalVotes) * 100) : 0;
                  return (
                    <div
                      key={s.id}
                      className={`rounded-xl border p-3.5 flex gap-3 items-center ${
                        isWinner ? "border-[#1cac78] bg-[#1cac78]/5" : "border-slate-100 dark:border-slate-800/60"
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                          isWinner ? "bg-[#1cac78] text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {i + 1}
                      </span>

                      <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800">
                        {s.project.coverImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={s.project.coverImage} alt={s.project.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-300 text-[9px]">{t.noImage}</div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate flex items-center gap-1.5">
                          {s.project.title}
                          {isWinner && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black bg-[#1cac78]/10 text-[#1cac78]">
                              <IconTrophy /> {t.winner}
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {s.category.name}
                          {s.project.projectType ? ` · ${s.project.projectType}` : ""} &bull; {t.byCreator.replace("{name}", s.creator.name)}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-sm font-black text-accent">
                          {(s._count.votes === 1 ? t.voteCountSingular : t.voteCountPlural).replace("{count}", String(s._count.votes))}
                        </p>
                        <p className="text-[10px] text-slate-400">{pct}%</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {ranked.length === 0 && (
                <div className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  <p className="text-xs text-slate-400">{t.noVotes}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
