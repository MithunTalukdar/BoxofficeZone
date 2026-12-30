"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useUser } from "@/context/UserContext";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/judgeDashboard";
import JudgeSubmissionsListPanel, { type JudgeSubmission } from "./components/JudgeSubmissionsListPanel";
import JudgeScoreFormPanel from "./components/JudgeScoreFormPanel";

export default function JudgeDashboardClient() {
  const router = useRouter();
  const { user } = useUser();
  const t = usePageDict(pageDictionaries);
  const [submissions, setSubmissions] = useState<JudgeSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) router.replace("/");
  }, [user, router]);

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/judge/submissions")
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't load assigned submissions.");
        setSubmissions(json?.data ?? []);
      })
      .catch((err) => {
        setSubmissions([]);
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load assigned submissions. Please try again.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!user?.hasJudgeAccess) return;
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [user?.hasJudgeAccess]);

  if (!user) {
    return (
      <>
        <Navbar />
        <main className="workspace min-h-screen bg-white dark:bg-black flex items-center justify-center p-8">
          <div className="text-center space-y-4 max-w-sm">
            <h1 className="text-xl font-black text-slate-900 dark:text-white">{t.redirecting.heading}</h1>
            <p className="text-sm text-slate-500">{t.redirecting.message}</p>
            <Link href="/" className="inline-block px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all">
              {t.redirecting.goHome}
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!user.hasJudgeAccess) {
    return (
      <>
        <Navbar />
        <main className="workspace min-h-screen bg-white dark:bg-black flex items-center justify-center p-8">
          <div className="text-center space-y-4 max-w-sm">
            <h1 className="text-xl font-black text-slate-900 dark:text-white">{t.noAccess.heading}</h1>
            <p className="text-sm text-slate-500">{t.noAccess.message}</p>
            <Link href="/" className="inline-block px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all">
              {t.noAccess.goHome}
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const selected = submissions.find((s) => s.id === selectedId) ?? null;

  return (
    <>
      <Navbar />
      <main className="workspace min-h-screen bg-slate-50 dark:bg-black pt-24 pb-16 relative overflow-x-clip">
        <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 glass rounded-3xl border border-violet-400/20 shadow-2xl">
          {loading ? (
            <p className="text-sm text-slate-400">{t.loading}</p>
          ) : loadError ? (
            <div role="alert" className="py-10 text-center space-y-3">
              <p className="text-sm font-semibold text-red-700 dark:text-red-300">{loadError}</p>
              <button type="button" onClick={load} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">Retry</button>
            </div>
          ) : selected ? (
            <JudgeScoreFormPanel
              submission={selected}
              onBack={() => setSelectedId(null)}
              onSaved={(updated) => {
                setSubmissions((prev) => prev.map((s) => (s.id === selected.id ? { ...s, ...updated } : s)));
                setSelectedId(null);
              }}
            />
          ) : (
            <JudgeSubmissionsListPanel submissions={submissions} onSelect={setSelectedId} />
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
