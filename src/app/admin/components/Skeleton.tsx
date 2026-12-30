import { PanelLoadingState } from "@/components/dashboard/WorkspaceAccessLoader";

function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-md bg-slate-200/85 dark:bg-white/10 ${className}`}>
      <div className="boz-shimmer-layer pointer-events-none absolute inset-0" />
    </div>
  );
}

/** A stack of shimmering rows with an active aurora sync bar */
export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return <PanelLoadingState label="Loading Admin panel…" rows={rows} />;
}

/** A compact stat-card skeleton, for dashboard grids */
export function SkeletonCard() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200/70 bg-white/70 p-4 space-y-3 backdrop-blur-lg dark:border-white/10 dark:bg-[#0d1228]/62">
      <div className="h-3 w-2/5 rounded-full bg-slate-200/80 dark:bg-white/10" />
      <div className="h-6 w-3/5 rounded-lg bg-slate-200/95 dark:bg-white/14" />
      <div className="boz-shimmer-layer pointer-events-none absolute inset-0" />
    </div>
  );
}

export default Skeleton;
