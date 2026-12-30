"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  Film,
  Send,
  Sparkles,
  Trophy,
  Award,
  UserRound,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { PanelLoadingState } from "@/components/dashboard/WorkspaceAccessLoader";
import type { NavSection } from "./types";

type ProfileData = {
  username?: string | null;
  displayName?: string | null;
  fullName?: string | null;
  designation?: string | null;
  bio?: string | null;
  city?: string | null;
  country?: string | null;
  avatar?: string | null;
  isVerified?: boolean;
  membership?: string | null;
};

type ProjectRow = {
  id: string;
  slug?: string | null;
  title: string;
  projectType?: string | null;
  coverImage?: string | null;
  poster?: string | null;
  submissions?: number;
  selections?: number;
  finalists?: number;
  visibility?: string | null;
};

export default function MyProfilePanel({ onNavigate }: { onNavigate?: (section: NavSection) => void }) {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [copied, setCopied] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      setLoading(true);
      setLoadError("");
      Promise.all([
        fetch("/api/v1/creator/profile").then((r) => r.json().then((json) => ({ ok: r.ok, json }))),
        fetch("/api/v1/projects/me").then((r) => r.json().then((json) => ({ ok: r.ok, json }))),
      ])
        .then(([profRes, projRes]) => {
          if (!active) return;
          if (!profRes.ok) {
            setLoadError(profRes.json?.error?.message || "Could not load your profile.");
            return;
          }
          setProfile(profRes.json?.data ?? null);
          const list = Array.isArray(projRes.json?.data)
            ? projRes.json.data
            : Array.isArray(projRes.json?.data?.projects)
              ? projRes.json.data.projects
              : [];
          setProjects(list);
        })
        .catch(() => {
          if (active) setLoadError("Could not load your profile.");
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

  if (loading) {
    return (
      <div className="glass rounded-2xl p-6">
        <PanelLoadingState label="Loading your profile showcase…" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div role="alert" className="rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/20 p-5 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {loadError}
        </span>
        <button
          type="button"
          onClick={() => setReloadTick((n) => n + 1)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-800 px-3 py-1.5 text-xs font-bold text-red-700 dark:text-red-300"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      </div>
    );
  }

  const name = profile?.displayName || profile?.fullName || profile?.username || "Creator";
  const username = profile?.username?.trim() || "";
  const publicPath = username ? `/creators/${encodeURIComponent(username)}` : "";
  const totalSubmissions = projects.reduce((sum, p) => sum + (Number(p.submissions) || 0), 0);
  const totalSelections = projects.reduce((sum, p) => sum + (Number(p.selections) || 0), 0);
  const totalFinalists = projects.reduce((sum, p) => sum + (Number(p.finalists) || 0), 0);
  const location = [profile?.city, profile?.country].filter(Boolean).join(", ");

  const copyShareUrl = async () => {
    if (!publicPath || typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${publicPath}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Profile Showcase Card */}
      <section className="cinema-card-holo glass rounded-3xl border border-slate-200/80 dark:border-violet-400/25 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0">
          <div className="w-20 h-20 rounded-2xl border border-violet-400/30 bg-gradient-to-br from-violet-600/20 to-cyan-500/20 overflow-hidden flex items-center justify-center shrink-0">
            {profile?.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatar} alt={name} className="w-full h-full object-cover" />
            ) : (
              <UserRound className="w-9 h-9 text-violet-500 dark:text-violet-300" />
            )}
          </div>
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white truncate">{name}</h1>
              {profile?.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                  <Check className="w-3 h-3" /> Verified
                </span>
              )}
              {profile?.membership && (
                <span className="rounded-full bg-violet-500/15 border border-violet-500/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                  {profile.membership}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {[profile?.designation, location, username ? `@${username}` : ""].filter(Boolean).join(" · ") ||
                "Complete your creator identity to showcase your projects publicly."}
            </p>
            {profile?.bio && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl line-clamp-2 pt-1">
                {profile.bio}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {publicPath && (
            <>
              <button
                type="button"
                onClick={copyShareUrl}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white/75 dark:bg-white/[0.04] px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-violet-400/60 transition-all"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied!" : "Copy Profile URL"}
              </button>
              <Link
                href={publicPath}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3.5 py-2 text-xs font-bold text-violet-700 dark:text-violet-200 hover:bg-violet-500/20 transition-all"
              >
                View Public Profile <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => onNavigate?.("edit-profile")}
            className="btn-red rounded-xl px-4 py-2 text-xs font-bold text-white"
          >
            Manage Profile
          </button>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Projects", value: projects.length, icon: Film, tone: "text-violet-600 dark:text-violet-300" },
          { label: "Total Submissions", value: totalSubmissions, icon: Send, tone: "text-cyan-600 dark:text-cyan-300" },
          { label: "Official Selections", value: totalSelections, icon: Trophy, tone: "text-emerald-600 dark:text-emerald-300" },
          { label: "Finalists", value: totalFinalists, icon: Award, tone: "text-amber-600 dark:text-amber-300" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="glass rounded-2xl border border-slate-200/75 dark:border-white/[0.08] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.tone}`} />
              </div>
              <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white tabular-nums">{kpi.value}</p>
            </div>
          );
        })}
      </section>

      {/* Projects Snapshot */}
      <section className="glass rounded-2xl border border-slate-200/75 dark:border-white/[0.08] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">Projects on Your Profile</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Preview how your creative slate and festival track record look to organizers.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate?.("offers")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-400/35 bg-fuchsia-500/10 px-3 py-1.5 text-xs font-bold text-fuchsia-700 dark:text-fuchsia-300 hover:bg-fuchsia-500/20"
            >
              <Sparkles className="w-3.5 h-3.5" /> View Offers
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.("create-project")}
              className="rounded-lg border border-slate-200 dark:border-white/15 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-primary"
            >
              + New Project
            </button>
          </div>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No projects created yet.</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Add your first project to start submitting to festivals and building your showcase.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {projects.slice(0, 6).map((p) => {
              const img = p.coverImage || p.poster;
              return (
                <Link
                  key={p.id}
                  href={`/projects/${encodeURIComponent(p.slug ?? p.id)}`}
                  className="group flex items-center gap-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white/75 dark:bg-slate-950/40 p-3.5 hover:border-violet-400/55 transition-all"
                >
                  <div className="w-12 h-16 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0 flex items-center justify-center font-black text-violet-500">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    ) : (
                      p.title[0]?.toUpperCase() ?? "P"
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-violet-600 dark:group-hover:text-cyan-300">
                      {p.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {p.projectType || "Project"} · {p.submissions ?? 0} submissions
                    </p>
                    {(p.selections ?? 0) > 0 && (
                      <span className="inline-block rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                        {p.selections} Selected
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
