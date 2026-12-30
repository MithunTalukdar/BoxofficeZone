import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/auth";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isSupportedLocale, pickPageDict } from "@/lib/i18n";
import { pageDictionaries } from "@/lib/i18n/pages/festivalVoteWatch";
import TicketCancelClient from "./TicketCancelClient";

async function getOrder(slug: string, id: string) {
  const festival = await prisma.festival.findFirst({ where: { slug }, select: { id: true, name: true, slug: true } });
  if (!festival) return null;

  const order = await prisma.ticketOrder.findFirst({
    where: { id, festivalId: festival.id },
    select: { id: true },
  });
  if (!order) return null;

  return { festivalName: festival.name, festivalSlug: festival.slug, orderId: order.id };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}): Promise<Metadata> {
  const { slug, id } = await params;
  const found = await getOrder(slug, id);
  if (!found) return {};
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
  const t = pickPageDict(pageDictionaries, locale);
  return { title: `${t.ticketCancel.meta.title} — ${found.festivalName} — BoxOfficeZone` };
}

export default async function TicketCancelPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const found = await getOrder(slug, id);
  if (!found) notFound();
  return <TicketCancelClient festivalSlug={found.festivalSlug} orderId={found.orderId} />;
}
