import React, { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TermsClient from "@/components/TermsClient";
import { Loader2 } from "lucide-react";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isSupportedLocale, pickPageDict } from "@/lib/i18n";
import { pageDictionaries } from "@/lib/i18n/pages/terms";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
  const t = pickPageDict(pageDictionaries, locale);
  return {
    title: t.metadataTitle,
    description: t.metadataDescription,
  };
}

function TermsLoadingFallback() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-black flex flex-col items-center justify-center pt-24">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-10 h-10 text-red animate-spin dark:text-blue-500" />
        <p className="text-slate-500 dark:text-slate-400 font-semibold text-sm animate-pulse">
          Loading Legal Hub...
        </p>
      </div>
    </div>
  );
}

export default function TermsPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen">
        <Suspense fallback={<TermsLoadingFallback />}>
          <TermsClient />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
