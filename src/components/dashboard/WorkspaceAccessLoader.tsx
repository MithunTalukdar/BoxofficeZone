"use client";

import BrandMark from "@/components/BrandMark";
import { CheckCircle2, Loader2, RefreshCw, ShieldCheck, Sparkles, AlertTriangle } from "lucide-react";

interface WorkspaceAccessLoaderProps {
  hubLabel: "Creator Hub" | "Organizer Hub" | "Admin Console" | "Judge Hub";
  title?: string;
  subtitle?: string;
}

export function WorkspaceAccessLoader({
  hubLabel,
  title,
  subtitle = "Verifying your workspace permissions, syncing tools, and preparing your studio panels.",
}: WorkspaceAccessLoaderProps) {
  const heading = title ?? `Preparing your ${hubLabel}`;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="space-y-6"
    >
      {/* Hero cinematic loading stage */}
      <div className="cinema-card-holo relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/85 p-6 sm:p-10 shadow-xl shadow-violet-950/5 backdrop-blur-2xl dark:border-violet-400/20 dark:bg-[#0c1024]/82 dark:shadow-black/50">
        {/* Top iridescent hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/80 to-transparent"
        />
        {/* Soft ambient spotlight orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 h-56 w-96 -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-500/20 via-fuchsia-500/18 to-cyan-400/20 blur-3xl dark:from-violet-600/25 dark:via-fuchsia-500/20 dark:to-cyan-400/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-8 h-48 w-48 rounded-full bg-cyan-400/12 blur-3xl dark:bg-cyan-500/14"
        />

        <div className="relative z-10 flex flex-col items-center text-center max-w-xl mx-auto">
          {/* Animated orbital cinema aperture */}
          <div className="relative flex h-24 w-24 items-center justify-center mb-6">
            <div
              aria-hidden="true"
              className="boz-loader-orbit absolute inset-0 rounded-full p-[2.5px]"
              style={{
                background:
                  "conic-gradient(from 0deg, rgba(139,92,246,0.08), rgba(167,139,250,0.95), rgba(232,121,249,0.95), rgba(34,211,238,0.95), rgba(139,92,246,0.08))",
                WebkitMask:
                  "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
                mask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
              }}
            />
            <div
              aria-hidden="true"
              className="boz-loader-orbit-rev absolute inset-2.5 rounded-full border border-dashed border-violet-400/50 dark:border-cyan-300/40"
            />
            <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200/90 bg-white/95 shadow-lg shadow-violet-500/15 dark:border-violet-300/25 dark:bg-[#141936]/95 dark:shadow-violet-500/25">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-violet-500/12 via-transparent to-cyan-400/12 animate-pulse"
              />
              <BrandMark className="relative h-7 w-auto" />
            </div>
          </div>

          {/* Live status eyebrow pill */}
          <div className="mb-3 inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-violet-300/60 bg-violet-50/90 px-3 sm:px-3.5 py-1 text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-[0.11em] sm:tracking-[0.18em] whitespace-nowrap text-violet-700 dark:border-violet-400/30 dark:bg-violet-500/12 dark:text-violet-200">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Checking workspace access…
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
            {heading}
          </h1>
          <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300/85 leading-relaxed max-w-md">
            {subtitle}
          </p>

          {/* Animated aurora progress sweep */}
          <div className="mt-6 w-full max-w-sm">
            <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
              <div
                aria-hidden="true"
                className="boz-loader-bar absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400 shadow-[0_0_16px_rgba(167,139,250,0.65)]"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="h-3 w-3 animate-spin text-violet-500 dark:text-cyan-300" />
                Live sync in progress
              </span>
              <span className="uppercase tracking-[0.14em] text-[10px] text-slate-400 dark:text-slate-500">
                {hubLabel}
              </span>
            </div>
          </div>

          {/* 3-step active checklist */}
          <div className="mt-6 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/10 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>Session verified</span>
            </div>
            <div className="flex items-center justify-center gap-2 rounded-xl border border-violet-300/75 bg-violet-50/90 px-3 py-2 text-xs font-semibold text-violet-700 dark:border-violet-400/35 dark:bg-violet-500/14 dark:text-violet-200">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 animate-pulse text-violet-500 dark:text-cyan-300" />
              <span>Checking role access</span>
            </div>
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 text-xs font-medium text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
              <Sparkles className="h-3.5 w-3.5 shrink-0 opacity-70 animate-pulse" />
              <span>Loading studio tools</span>
            </div>
          </div>
        </div>
      </div>

      {/* Shimmering dashboard preview skeleton */}
      <div aria-hidden="true" className="space-y-4">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white/70 p-4 backdrop-blur-xl dark:border-white/10 dark:bg-[#0d1228]/65"
            >
              <div className="flex items-center justify-between">
                <div className="h-3 w-20 rounded-full bg-slate-200/90 dark:bg-white/10" />
                <div className="h-8 w-8 rounded-xl bg-violet-100/80 dark:bg-violet-500/15" />
              </div>
              <div className="mt-4 h-7 w-16 rounded-lg bg-slate-200/90 dark:bg-white/10" />
              <div className="mt-2 h-2.5 w-24 rounded-full bg-slate-200/70 dark:bg-white/[0.07]" />
              <div className="boz-shimmer-layer pointer-events-none absolute inset-0" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white/70 p-5 backdrop-blur-xl lg:col-span-2 dark:border-white/10 dark:bg-[#0d1228]/65">
            <div className="flex items-center justify-between mb-4">
              <div className="h-4 w-40 rounded-full bg-slate-200/90 dark:bg-white/10" />
              <div className="h-6 w-20 rounded-full bg-violet-100/80 dark:bg-violet-500/15" />
            </div>
            <div className="space-y-3">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-center gap-3 rounded-xl border border-slate-100/80 bg-slate-50/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]">
                  <div className="h-10 w-10 shrink-0 rounded-xl bg-slate-200/90 dark:bg-white/10" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-2/5 rounded-full bg-slate-200/90 dark:bg-white/10" />
                    <div className="h-2.5 w-3/5 rounded-full bg-slate-200/70 dark:bg-white/[0.07]" />
                  </div>
                  <div className="h-7 w-20 rounded-full bg-slate-200/80 dark:bg-white/[0.09]" />
                </div>
              ))}
            </div>
            <div className="boz-shimmer-layer pointer-events-none absolute inset-0" />
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white/70 p-5 backdrop-blur-xl dark:border-white/10 dark:bg-[#0d1228]/65">
            <div className="h-4 w-32 rounded-full bg-slate-200/90 dark:bg-white/10 mb-4" />
            <div className="space-y-3">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="space-y-1.5">
                  <div className="h-3 w-4/5 rounded-full bg-slate-200/85 dark:bg-white/10" />
                  <div className="h-2.5 w-1/2 rounded-full bg-slate-200/60 dark:bg-white/[0.06]" />
                </div>
              ))}
            </div>
            <div className="boz-shimmer-layer pointer-events-none absolute inset-0" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function WorkspaceSidebarSkeleton({ collapsed = false }: { collapsed?: boolean }) {
  const widths = ["w-3/4", "w-2/3", "w-4/5", "w-3/5", "w-2/3", "w-3/4", "w-1/2", "w-4/5"];
  return (
    <div aria-hidden="true" className="space-y-2 py-1 px-1">
      {!collapsed && (
        <div className="px-2 pb-1">
          <div className="h-2.5 w-16 rounded-full bg-slate-200/80 dark:bg-white/10 animate-pulse" />
        </div>
      )}
      {widths.map((w, idx) => (
        <div
          key={idx}
          className={`relative overflow-hidden flex items-center gap-3 rounded-xl px-2.5 py-2.5 bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/50 dark:border-white/[0.05] ${
            collapsed ? "justify-center" : ""
          }`}
          style={{ opacity: Math.max(0.45, 1 - idx * 0.065) }}
        >
          <div className="h-4 w-4 shrink-0 rounded-md bg-slate-200/90 dark:bg-violet-400/20" />
          {!collapsed && <div className={`h-3 rounded-full bg-slate-200/90 dark:bg-white/12 ${w}`} />}
          <div className="boz-shimmer-layer pointer-events-none absolute inset-0" />
        </div>
      ))}
    </div>
  );
}

export function WorkspaceUnavailableState({ onRetry }: { onRetry?: () => void }) {
  return (
    <div
      role="status"
      className="cinema-card-holo relative overflow-hidden rounded-3xl border border-amber-300/60 bg-white/90 p-8 sm:p-10 text-center shadow-lg backdrop-blur-2xl dark:border-amber-400/25 dark:bg-[#0d1228]/88 max-w-xl mx-auto"
    >
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/60 bg-amber-500/12 text-amber-600 dark:border-amber-400/30 dark:text-amber-300">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white">
        Workspace unavailable
      </h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300/85 max-w-md mx-auto">
        We couldn&apos;t load your active workspace right now. Refresh the page or select an active workspace from the menu.
      </p>
      <button
        type="button"
        onClick={() => (onRetry ? onRetry() : window.location.reload())}
        className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-violet-500/25 transition hover:brightness-110 cursor-pointer"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Refresh Workspace
      </button>
    </div>
  );
}

interface PanelLoadingStateProps {
  label?: string;
  subtitle?: string;
  rows?: number;
  withBadge?: boolean;
  compact?: boolean;
}

export function PanelLoadingState({
  label = "Loading panel…",
  subtitle = "Fetching latest records and syncing controls",
  rows = 4,
  withBadge = true,
  compact = false,
}: PanelLoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={compact ? "space-y-3" : "space-y-4"}
    >
      {/* Active cinematic progress header */}
      <div className={`cinema-card-holo relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/82 backdrop-blur-xl shadow-sm dark:border-violet-400/20 dark:bg-[#0d1228]/78 ${compact ? "px-4 py-3" : "px-5 py-4"}`}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/75 to-transparent"
        />
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Compact orbital ring */}
            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center">
              <div
                aria-hidden="true"
                className="boz-loader-orbit absolute inset-0 rounded-full"
                style={{
                  background:
                    "conic-gradient(from 0deg, rgba(139,92,246,0.12), rgba(167,139,250,0.95), rgba(232,121,249,0.95), rgba(34,211,238,0.95), rgba(139,92,246,0.12))",
                  WebkitMask:
                    "radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 1.5px))",
                  mask: "radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 1.5px))",
                }}
              />
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.75)]" />
            </div>
            <div className="min-w-0">
              <p className={`font-bold text-slate-900 dark:text-white truncate ${compact ? "text-xs" : "text-sm"}`}>
                {label}
              </p>
              {!compact && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-violet-300/60 bg-violet-50/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-violet-700 dark:border-violet-400/30 dark:bg-violet-500/12 dark:text-violet-200 shrink-0">
            <Loader2 className="h-2.5 w-2.5 animate-spin" />
            Syncing
          </span>
        </div>

        {/* Continuous aurora sweep bar */}
        <div className="relative mt-3 h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
          <div
            aria-hidden="true"
            className="boz-loader-bar absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400 shadow-[0_0_12px_rgba(167,139,250,0.6)]"
          />
        </div>
      </div>

      {/* Shimmering preview rows */}
      {rows > 0 && (
        <div aria-hidden="true" className="space-y-2.5">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className="relative overflow-hidden flex items-center gap-4 p-4 rounded-xl border border-slate-200/70 bg-white/70 backdrop-blur-lg dark:border-white/10 dark:bg-[#0d1228]/62"
              style={{ opacity: Math.max(0.5, 1 - i * 0.08) }}
            >
              <div className="w-11 h-11 shrink-0 rounded-xl bg-violet-100/80 dark:bg-violet-500/14" />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="h-3.5 w-2/5 rounded-full bg-slate-200/90 dark:bg-white/12" />
                <div className="h-2.5 w-1/4 rounded-full bg-slate-200/70 dark:bg-white/[0.07]" />
              </div>
              {withBadge && (
                <div className="h-6 w-16 rounded-full bg-slate-200/80 dark:bg-white/[0.09] shrink-0" />
              )}
              <div className="boz-shimmer-layer pointer-events-none absolute inset-0" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function InlineLoadingBar({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="py-3 space-y-2">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-500 dark:text-cyan-300 shrink-0" />
        <span>{label}</span>
      </div>
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
        <div
          aria-hidden="true"
          className="boz-loader-bar absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400"
        />
      </div>
    </div>
  );
}

