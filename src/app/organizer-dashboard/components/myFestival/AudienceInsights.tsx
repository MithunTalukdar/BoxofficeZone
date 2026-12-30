import { SectionCard, StatTile } from "./shared";

// No visitor/analytics tracking exists yet for public festival pages —
// this section is illustrative sample content until that's built.
const SAMPLE = {
  countries: 24,
  cities: 61,
  medianAge: 29,
  returningVisitors: "34%",
  pageViews: "12.4K",
  trailerViews: "3.1K",
  votes: "890",
  watchTime: "5.2K hrs",
};

export default function AudienceInsights() {
  return (
    <SectionCard
      title="Audience Insights"
      sample
      subtitle="Public page analytics — coming soon"
      icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 002 2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
    >
      <div className="grid grid-cols-4 gap-3">
        <StatTile label="Countries" value={SAMPLE.countries} />
        <StatTile label="Cities" value={SAMPLE.cities} />
        <StatTile label="Median Age" value={SAMPLE.medianAge} />
        <StatTile label="Returning" value={SAMPLE.returningVisitors} />
        <StatTile label="Page Views" value={SAMPLE.pageViews} />
        <StatTile label="Trailer Views" value={SAMPLE.trailerViews} />
        <StatTile label="Votes" value={SAMPLE.votes} />
        <StatTile label="Watch Time" value={SAMPLE.watchTime} />
      </div>
    </SectionCard>
  );
}
