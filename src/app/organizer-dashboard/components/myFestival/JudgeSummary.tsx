import { OrgNavSection } from "../types";
import { SectionCard, StatTile, ProgressTile } from "./shared";

export default function JudgeSummary({
  judgeSummary,
  onNavigate,
}: {
  judgeSummary: { assigned: number; pendingReviews: number; completedReviews: number; delayedReviews: number };
  onNavigate?: (section: OrgNavSection) => void;
}) {
  const go = () => onNavigate?.("manage-judges");
  const total = judgeSummary.pendingReviews + judgeSummary.completedReviews;
  const completionPct = total > 0 ? Math.round((judgeSummary.completedReviews / total) * 100) : null;

  return (
    <SectionCard
      title="Judge Summary"
      icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>}
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
        <StatTile label="Judges Assigned" value={judgeSummary.assigned} onClick={go} />
        <StatTile label="Pending Reviews" value={judgeSummary.pendingReviews} onClick={go} />
        <StatTile label="Completed Reviews" value={judgeSummary.completedReviews} onClick={go} accent="text-[#1cac78]" />
        <StatTile label="Delayed Reviews" value={judgeSummary.delayedReviews} onClick={go} urgent={judgeSummary.delayedReviews > 0} />
      </div>
      <ProgressTile label="Review Progress" pct={completionPct} accent="#1cac78" detail="Completed reviews out of all assigned so far" />
      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-3">
        Average Score isn&apos;t tracked yet — judges currently record a selection status rather than a numeric score.
      </p>
    </SectionCard>
  );
}
