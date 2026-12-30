import { OrgNavSection } from "../types";
import { SectionCard, StatTile } from "./shared";

export default function AwardsProgress({
  awardsProgress,
  onNavigate,
}: {
  awardsProgress: {
    categories: number;
    nominees: number;
    winners: number;
    certificatesReady: number;
    resultsPublished: boolean;
    announcementDate: string | null;
    latestResultTitle: string | null;
  };
  onNavigate?: (section: OrgNavSection) => void;
}) {
  const go = () => onNavigate?.("publish-results");
  return (
    <SectionCard
      title="Awards Progress"
      icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 4.5v3.375c0 .621-.504 1.125-1.125 1.125H4.5m0-4.5V9m0 0h4.5m10.5 0V4.5m0 4.5h-4.5m4.5 0V9M4.5 15v4.125c0 .621.504 1.125 1.125 1.125H9m10.5-5.25V19.5c0 .621-.504 1.125-1.125 1.125H15" /></svg>}
    >
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Award Categories" value={awardsProgress.categories} onClick={() => onNavigate?.("manage-festivals")} />
        <StatTile label="Nominees" value={awardsProgress.nominees} onClick={go} />
        <StatTile label="Winners Selected" value={awardsProgress.winners} onClick={go} accent="text-[#1cac78]" />
        <StatTile label="Certificates Ready" value={awardsProgress.certificatesReady} onClick={go} />
        <StatTile label="Trophies Ordered" value="—" />
        <StatTile
          label="Announcement"
          value={awardsProgress.resultsPublished ? "Published" : (awardsProgress.announcementDate ?? "TBD")}
        />
      </div>
      {awardsProgress.latestResultTitle && (
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">Latest published edition: {awardsProgress.latestResultTitle}</p>
      )}
    </SectionCard>
  );
}
