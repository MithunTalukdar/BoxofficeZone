import { PanelLoadingState } from "@/components/dashboard/WorkspaceAccessLoader";

function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-md bg-slate-200/85 dark:bg-white/10 ${className}`}>
      <div className="boz-shimmer-layer pointer-events-none absolute inset-0" />
    </div>
  );
}

/** A row that mimics a title + subtitle list item (submissions, results, laurels, wishlist, etc.) */
export function SkeletonRow({ withBadge = true }: { withBadge?: boolean }) {
  return (
    <div className="relative overflow-hidden flex items-center gap-4 p-4 rounded-xl border border-slate-200/70 bg-white/70 backdrop-blur-lg dark:border-white/10 dark:bg-[#0d1228]/62">
      <div className="w-11 h-11 shrink-0 rounded-xl bg-violet-100/80 dark:bg-violet-500/14" />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="h-3.5 w-2/5 rounded-full bg-slate-200/90 dark:bg-white/12" />
        <div className="h-2.5 w-1/4 rounded-full bg-slate-200/70 dark:bg-white/[0.07]" />
      </div>
      {withBadge && <div className="h-6 w-16 rounded-full bg-slate-200/80 dark:bg-white/[0.09] shrink-0" />}
      <div className="boz-shimmer-layer pointer-events-none absolute inset-0" />
    </div>
  );
}

/** A stack of shimmering rows with an active aurora sync bar */
export function SkeletonList({ rows = 4, withBadge = true }: { rows?: number; withBadge?: boolean }) {
  return <PanelLoadingState label="Loading panel…" rows={rows} withBadge={withBadge} />;
}

/** A table row skeleton, matching <td> columns */
export function SkeletonTableRow({ cols = 4 }: { cols?: number }) {
  return (
    <tr className="border-b border-slate-100 dark:border-white/[0.06]">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-4">
          <Skeleton className="h-3.5 w-full max-w-[140px]" />
        </td>
      ))}
    </tr>
  );
}

/** A compact card skeleton, e.g. for grid layouts (2-col results, tickets) */
export function SkeletonCard() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200/70 bg-white/70 p-4 space-y-3 backdrop-blur-lg dark:border-white/10 dark:bg-[#0d1228]/62">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2 flex-1">
          <div className="h-3.5 w-3/5 rounded-full bg-slate-200/90 dark:bg-white/12" />
          <div className="h-2.5 w-2/5 rounded-full bg-slate-200/70 dark:bg-white/[0.07]" />
        </div>
        <div className="h-5 w-16 rounded-full bg-violet-100/80 dark:bg-violet-500/15 shrink-0" />
      </div>
      <div className="h-px w-full bg-slate-200/60 dark:bg-white/10" />
      <div className="flex items-center justify-between gap-2">
        <div className="h-2.5 w-1/4 rounded-full bg-slate-200/70 dark:bg-white/[0.07]" />
        <div className="flex gap-1.5">
          <div className="h-7 w-16 rounded-lg bg-slate-200/80 dark:bg-white/10" />
          <div className="h-7 w-16 rounded-lg bg-slate-200/80 dark:bg-white/10" />
        </div>
      </div>
      <div className="boz-shimmer-layer pointer-events-none absolute inset-0" />
    </div>
  );
}

export default Skeleton;
