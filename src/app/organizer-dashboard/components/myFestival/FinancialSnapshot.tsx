import { SectionCard, StatTile, money } from "./shared";

export default function FinancialSnapshot({
  financials,
  currency,
}: {
  financials: {
    submissionRevenue: number;
    ticketRevenue: number;
    marketingRevenue: number;
    sponsorRevenue: number;
    platformFees: number;
    taxes: number;
    pendingPayout: number;
    availableBalance: number;
  };
  currency?: string | null;
}) {
  return (
    <SectionCard
      title="Financial Snapshot"
      subtitle="Submission and ticket figures are live; fees, taxes, and payout below are estimates"
      accent="#1cac78"
      icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V6m0 2v8m0 0v2m0-2c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatTile label="Submission Revenue" value={money(financials.submissionRevenue, currency)} accent="text-[#1cac78]" />
        <StatTile label="Ticket Revenue" value={money(financials.ticketRevenue, currency)} accent="text-[#1cac78]" />
        <StatTile label="Marketing Revenue" value={money(financials.marketingRevenue, currency)} />
        <StatTile label="Sponsor Revenue" value={money(financials.sponsorRevenue, currency)} />
        <StatTile label="Platform Fees (est.)" value={money(financials.platformFees, currency)} />
        <StatTile label="Taxes (est.)" value={money(financials.taxes, currency)} />
        <StatTile label="Pending Payout (est.)" value={money(financials.pendingPayout, currency)} />
        <StatTile label="Available Balance" value={money(financials.availableBalance, currency)} accent="text-accent" />
      </div>
    </SectionCard>
  );
}
