// Shared loading placeholders for public pages. Each mirrors the footprint of
// the real content so nothing jumps when data arrives. `label` is read by
// screen readers only (pass the page's own translated "Loading…" string).

function Bar({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-slate-200 dark:bg-slate-800 ${className}`} />;
}

/** One festival / project / ticket listing card. */
function ListingCardSkeleton({ poster }: { poster: boolean }) {
  return (
    <div className="glass rounded-lg overflow-hidden" aria-hidden="true">
      <div className="flex flex-row">
        <div
          className={`shrink-0 animate-pulse bg-slate-200 dark:bg-slate-800 ${
            poster ? "w-24 aspect-[2/2.8] m-4 rounded-lg sm:m-0 sm:rounded-none sm:w-44 sm:aspect-auto sm:self-stretch" : "w-24 h-24 m-4 rounded-lg sm:m-0 sm:rounded-none sm:w-56 sm:h-auto sm:self-stretch sm:min-h-44"
          }`}
        />
        <div className="flex-1 min-w-0 space-y-3 py-4 pr-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Bar className="h-5 w-16 rounded-full" />
            <Bar className="h-3 w-24" />
          </div>
          <Bar className="h-5 w-3/5" />
          <Bar className="h-3 w-2/5" />
          <div className="hidden sm:block space-y-2 pt-1">
            <Bar className="h-3 w-full" />
            <Bar className="h-3 w-4/5" />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Bar className="h-5 w-14 rounded-full" />
            <Bar className="h-5 w-20 rounded-full" />
            <Bar className="h-5 w-12 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Stack of listing-card skeletons for the festivals / projects / tickets pages. */
export function ListingSkeleton({ count = 5, poster = false, label = "Loading" }: { count?: number; poster?: boolean; label?: string }) {
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }).map((_, i) => (
        <ListingCardSkeleton key={i} poster={poster} />
      ))}
    </div>
  );
}

/** Generic centered-panel placeholder (cart, account, login screens). */
export function PanelSkeleton({ label = "Loading", className = "" }: { label?: string; className?: string }) {
  return (
    <div className={`mx-auto w-full max-w-md space-y-4 ${className}`} role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      <Bar className="h-6 w-2/5" />
      <Bar className="h-4 w-3/5" />
      <div className="space-y-3 pt-2">
        <Bar className="h-11 w-full" />
        <Bar className="h-11 w-full" />
        <Bar className="h-11 w-full" />
      </div>
    </div>
  );
}
