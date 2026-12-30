"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ExternalLink, RefreshCw, ShieldAlert } from "lucide-react";

type CreatorProjectRow = {
  id: string;
  slug?: string | null;
  title: string;
  projectType?: string | null;
  privacy?: string | null;
  status?: string | null;
  isPublic?: boolean;
};

export default function ProjectRentSalePanel() {
  const [projects, setProjects] = useState<CreatorProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      setLoading(true);
      setLoadError("");
      fetch("/api/v1/projects/me")
        .then(async (res) => {
          const json = await res.json().catch(() => null);
          if (!res.ok) throw new Error(json?.error?.message || "Could not load your projects.");
          const list = Array.isArray(json?.data?.projects)
            ? json.data.projects
            : Array.isArray(json?.data)
            ? json.data
            : [];
          if (active) setProjects(list);
        })
        .catch((err) => {
          if (active) setLoadError(err instanceof Error ? err.message : "Could not load your projects.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [reloadTick]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Rent / Sale Project</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Prepare your projects for marketplace discovery and rights licensing.
          </p>
        </div>
        <Link
          href="/projects"
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:border-primary dark:border-slate-700 dark:text-slate-200"
        >
          Browse Marketplace <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100 flex gap-3">
        <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">Bilateral Sale / Rent Escrow Agreement Pending Approval</p>
          <p className="text-xs leading-5 opacity-90">
            Festival submission consent never authorizes selling or renting your project. Real-money project sale/rent transactions and escrow payouts stay safely paused until both-party legal agreements and live payment gateway settlement rules are approved by BoxOfficeZone.
          </p>
        </div>
      </div>

      {loadError ? (
        <div role="alert" className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <span className="inline-flex items-center gap-2"><AlertCircle className="h-4 w-4" /> {loadError}</span>
          <button type="button" onClick={() => setReloadTick((n) => n + 1)} className="inline-flex items-center gap-1 font-bold underline">
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      ) : loading ? (
        <div className="h-36 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800/50" />
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-3 dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-bold text-slate-800 dark:text-white">No projects found in your account yet.</p>
          <Link href="/creator-dashboard?section=create-project" className="btn-red inline-block rounded-xl px-5 py-2 text-xs font-bold">
            Create Your First Project
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {projects.map((p) => (
            <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">{p.title}</h2>
                  <p className="text-xs text-slate-500">
                    {p.projectType || "Project"} · Visibility: {p.privacy || (p.isPublic ? "Public" : "Private")}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Awaiting Agreement
                </span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {p.slug && (
                  <Link href={`/projects/${p.slug}`} target="_blank" className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold dark:border-slate-700">
                    View Page ↗
                  </Link>
                )}
                <Link href="/creator-dashboard?section=my-projects" className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white dark:bg-indigo-600">
                  Manage Rights &amp; Visibility
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
