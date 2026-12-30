import { OrgNavSection } from "../types";
import { SectionCard, StatTile, money } from "./shared";

function Stars({ score }: { score: number }) {
  const filled = Math.round(score / 20);
  return (
    <div className="flex items-center gap-0.5" title={`${score}/100`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={`w-4 h-4 ${i < filled ? "text-amber-400 fill-amber-400" : "text-slate-300 dark:text-slate-700 fill-transparent"}`} stroke="currentColor" strokeWidth="1.5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.562.562 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
        </svg>
      ))}
    </div>
  );
}

type LifetimeStats = {
  pastEditions: number;
  totalSubmissions: number | null;
  totalTicketOrders: number | null;
  totalTicketsSold: number | null;
  totalTicketRevenue: number | null;
  totalSubmissionRevenue: number | null;
  totalDonationAmount: number | null;
};

export default function OverviewStats({
  overviewStats,
  performanceScore,
  lifetime,
  currency,
  onNavigate,
}: {
  overviewStats: {
    daysRemaining: number | null;
    submissionDeadline: string | null;
    screeningDays: string | null;
    awardCeremony: string | null;
    quickStats: {
      totalVisitors: number | null;
      totalSubmissions: number | null;
      totalCountries: number | null;
      revenue: number | null;
      ticketsSold: number | null;
      sponsors: number | null;
      volunteers: number | null;
      judges: number | null;
      messages: number | null;
    };
  };
  performanceScore: number;
  lifetime?: LifetimeStats;
  currency?: string | null;
  onNavigate?: (section: OrgNavSection) => void;
}) {
  const q = overviewStats.quickStats;
  const untracked = [
    q.totalVisitors == null && "Visitors",
    q.sponsors == null && "Sponsors",
    q.volunteers == null && "Volunteers",
    q.messages == null && "Messages",
  ].filter(Boolean) as string[];

  return (
    <SectionCard
      title="Festival at a Glance"
      icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 17V9m6 8V5M3 3v18h18" /></svg>}
    >
      <div className="grid gap-5 md:grid-cols-2">
        {/* Health + Days Remaining, side by side */}
        <div className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="w-11 h-11 rounded-lg bg-amber-400/10 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-amber-400" fill="currentColor" viewBox="0 0 24 24"><path d="M11.48 3.5l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.386a.562.562 0 01-.84.61l-4.725-2.885a.562.562 0 00-.586 0l-4.725 2.885a.562.562 0 01-.84-.61l1.285-5.386a.563.563 0 00-.182-.557L2.02 10.386c-.38-.325-.178-.948.321-.988l5.518-.442a.563.563 0 00.475-.345L10.46 3.5a.562.562 0 011.02 0z" /></svg>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Festival Health</p>
            <Stars score={performanceScore} />
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Score: {performanceScore}/100</p>
          </div>
        </div>

        <div className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <span className="text-lg font-black text-accent">{overviewStats.daysRemaining ?? "—"}</span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Days Remaining</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              Deadline {overviewStats.submissionDeadline ?? "TBD"} · Screening {overviewStats.screeningDays ?? "TBD"} · Awards {overviewStats.awardCeremony ?? "TBD"}
            </p>
          </div>
        </div>
      </div>

      {/* Only tracked stats get full tiles — keeps this from turning into a wall of dashes */}
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 mt-5">
        {q.totalSubmissions != null && <StatTile label="Submissions" value={q.totalSubmissions} onClick={() => onNavigate?.("submissions")} />}
        {q.totalCountries != null && <StatTile label="Countries" value={q.totalCountries} />}
        {q.revenue != null && <StatTile label="Revenue" value={money(q.revenue, currency)} accent="text-[#1cac78]" />}
        {q.ticketsSold != null && <StatTile label="Tickets Sold" value={q.ticketsSold} onClick={() => onNavigate?.("my-tickets")} />}
        {q.judges != null && <StatTile label="Judges" value={q.judges} onClick={() => onNavigate?.("manage-judges")} />}
      </div>

      {untracked.length > 0 && (
        <p className="text-[11px] text-slate-400 mt-3">Not tracked yet: {untracked.join(", ")}</p>
      )}

      {/* Lifetime = every archived past edition + this edition's live numbers.
          Only worth showing once there's at least one past edition — before
          that it's identical to the tiles above. */}
      {lifetime && lifetime.pastEditions > 0 && (
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5">
            Lifetime (across {lifetime.pastEditions} past edition{lifetime.pastEditions === 1 ? "" : "s"} + this one)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {lifetime.totalSubmissions != null && <StatTile label="Submissions" value={lifetime.totalSubmissions} />}
            {lifetime.totalTicketOrders != null && <StatTile label="Ticket Orders" value={lifetime.totalTicketOrders} />}
            {lifetime.totalTicketRevenue != null && <StatTile label="Ticket Revenue" value={money(lifetime.totalTicketRevenue, currency)} accent="text-[#1cac78]" />}
            {lifetime.totalDonationAmount != null && <StatTile label="Donations" value={money(lifetime.totalDonationAmount, currency)} accent="text-[#1cac78]" />}
          </div>
        </div>
      )}
    </SectionCard>
  );
}
