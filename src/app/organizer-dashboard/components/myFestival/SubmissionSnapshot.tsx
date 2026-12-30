import { OrgNavSection } from "../types";
import { SectionCard, StatTile } from "./shared";

export default function SubmissionSnapshot({
  snapshot,
  onNavigate,
}: {
  snapshot: {
    newToday: number;
    pendingReview: number;
    inJudging: number;
    selected: number;
    rejected: number;
    withdrawn: number;
    needAttention: number;
    lateSubmission: number;
    incompleteSubmission: number;
  };
  onNavigate?: (section: OrgNavSection) => void;
}) {
  const go = () => onNavigate?.("submissions");
  return (
    <SectionCard
      title="Submission Snapshot"
      icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>}
    >
      <div className="grid grid-cols-3 sm:grid-cols-3 gap-3">
        <StatTile label="New Today" value={snapshot.newToday} onClick={go} />
        <StatTile label="Pending Review" value={snapshot.pendingReview} onClick={go} />
        <StatTile label="In Judging" value={snapshot.inJudging} onClick={go} />
        <StatTile label="Selected" value={snapshot.selected} onClick={go} accent="text-[#1cac78]" />
        <StatTile label="Rejected" value={snapshot.rejected} onClick={go} accent="text-slate-500" />
        <StatTile label="Withdrawn" value={snapshot.withdrawn} onClick={go} accent="text-slate-500" />
        <StatTile label="Need Attention" value={snapshot.needAttention} onClick={go} urgent={snapshot.needAttention > 0} />
        <StatTile label="Late Submission" value={snapshot.lateSubmission} onClick={go} urgent={snapshot.lateSubmission > 0} />
        <StatTile label="Incomplete" value={snapshot.incompleteSubmission} onClick={go} accent="text-amber-500" />
      </div>
    </SectionCard>
  );
}
