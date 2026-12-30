import { OrgNavSection } from "../types";
import { SectionCard, StatTile, ProgressTile, money } from "./shared";

export default function TicketSnapshot({
  ticketSnapshot,
  currency,
  onNavigate,
}: {
  ticketSnapshot: {
    revenue: number | null;
    todaysSales: number | null;
    occupancy: number | null;
    mostPopularTicket: string | null;
    refunds: number | null;
    hasTickets: boolean;
  };
  currency?: string | null;
  onNavigate?: (section: OrgNavSection) => void;
}) {
  const go = () => onNavigate?.("manage-tickets");

  const icon = <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" /></svg>;

  if (!ticketSnapshot.hasTickets) {
    return (
      <SectionCard title="Ticket Snapshot" icon={icon}>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Ticketing isn&apos;t set up for this festival yet.{" "}
          <button onClick={go} className="text-accent font-bold hover:underline">
            Set up tickets
          </button>
        </p>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Ticket Snapshot" icon={icon}>
      <div className="grid grid-cols-3 gap-3 mb-3">
        {ticketSnapshot.revenue != null && <StatTile label="Revenue" value={money(ticketSnapshot.revenue, currency)} onClick={go} />}
        {ticketSnapshot.todaysSales != null && <StatTile label="Today's Sales" value={money(ticketSnapshot.todaysSales, currency)} onClick={go} />}
        {ticketSnapshot.refunds != null && <StatTile label="Refunds" value={ticketSnapshot.refunds} onClick={go} accent="text-amber-500" />}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <ProgressTile label="Occupancy" pct={ticketSnapshot.occupancy} accent="#1cac78" />
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-center">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Most Popular</p>
          <button onClick={go} className="text-sm font-black text-accent hover:underline text-left mt-1">
            {ticketSnapshot.mostPopularTicket ?? "—"}
          </button>
        </div>
      </div>
    </SectionCard>
  );
}
