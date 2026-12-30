import { OrgNavSection } from "../types";
import { SectionCard, StatTile } from "./shared";

// No marketing-campaign model exists yet — sample content until that's built.
const SAMPLE = {
  emailCampaigns: 3,
  openRate: "42%",
  clickRate: "9%",
  socialReach: "8.6K",
  homepageFeature: "Not featured",
  featuredListing: "Not featured",
  blogPromotion: "None scheduled",
  pressRelease: "None sent",
};

export default function MarketingSummary({ onNavigate }: { onNavigate?: (section: OrgNavSection) => void }) {
  return (
    <SectionCard
      title="Marketing Summary"
      sample
      subtitle="Campaign tracking — coming soon"
      icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>}
      action={
        <button onClick={() => onNavigate?.("marketing")} className="btn-ghost text-xs px-3 py-1.5 border">
          Launch Marketing
        </button>
      }
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatTile label="Email Campaigns" value={SAMPLE.emailCampaigns} />
        <StatTile label="Open Rate" value={SAMPLE.openRate} />
        <StatTile label="Click Rate" value={SAMPLE.clickRate} />
        <StatTile label="Social Reach" value={SAMPLE.socialReach} />
      </div>
      <div className="grid grid-cols-2 gap-2 mt-3 text-xs text-slate-500 dark:text-slate-400">
        <p>Homepage Feature: {SAMPLE.homepageFeature}</p>
        <p>Featured Listing: {SAMPLE.featuredListing}</p>
        <p>Blog Promotion: {SAMPLE.blogPromotion}</p>
        <p>Press Release: {SAMPLE.pressRelease}</p>
      </div>
    </SectionCard>
  );
}
