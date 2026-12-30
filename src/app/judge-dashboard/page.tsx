import { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isSupportedLocale, pickPageDict } from "@/lib/i18n";
import { pageDictionaries } from "@/lib/i18n/pages/judgeDashboard";
import JudgeDashboardClient from "./JudgeDashboardClient";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
  const t = pickPageDict(pageDictionaries, locale);
  return {
    title: t.meta.title,
    description: t.meta.description,
  };
}

export default function JudgeDashboardPage() {
  return (
    <Suspense fallback={null}>
      <JudgeDashboardClient />
    </Suspense>
  );
}
