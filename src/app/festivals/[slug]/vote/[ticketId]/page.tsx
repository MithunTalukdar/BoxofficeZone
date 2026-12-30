import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/auth";
import { festivalDirectLinkOr } from "@/lib/server/public-festivals";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isSupportedLocale, pickPageDict } from "@/lib/i18n";
import { pageDictionaries } from "@/lib/i18n/pages/festivalVoteWatch";
import VoteClient from "./VoteClient";

async function getFestival(slug: string) {
  return prisma.festival.findFirst({
    where: { slug, OR: festivalDirectLinkOr() },
    select: { name: true, coverImage: true, logo: true },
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
  return { title: `${t.vote.meta.titlePrefix} — ${festival.name} — BoxOfficeZone` };
}

export default async function FestivalVotePage({
  params,
}: {
  params: Promise<{ slug: string; ticketId: string }>;
}) {
  const { slug, ticketId } = await params;
  const festival = await getFestival(slug);
  if (!festival) notFound();

  return <VoteClient slug={slug} ticketId={ticketId} fallbackFestival={festival} />;
}
