import { SectionCard, money } from "./shared";

export default function InsightsPanel({
  insights,
  currency,
}: {
  insights: {
    topCountries: { country: string; count: number }[];
    bestCategory: string | null;
    leastActiveCategory: { name: string; count: number } | null;
    growthPct: number;
    avgSubmissionFee: number | null;
    selectionRate: number;
  };
  currency?: string | null;
}) {
  const bullets: { text: string; tone?: "good" | "warn" }[] = [];

  bullets.push({
    text:
      insights.growthPct >= 0
        ? `Your festival received ${insights.growthPct}% more submissions in the last 30 days than the 30 days before.`
        : `Submissions are down ${Math.abs(insights.growthPct)}% over the last 30 days compared to the prior 30.`,
    tone: insights.growthPct >= 0 ? "good" : "warn",
  });

  if (insights.topCountries.length) {
    bullets.push({
      text: `Most submissions came from ${insights.topCountries.map((c) => c.country).join(", ")}.`,
    });
  }

  if (insights.bestCategory) {
    bullets.push({ text: `Best performing category: ${insights.bestCategory}.` });
  }

  if (insights.avgSubmissionFee != null) {
    bullets.push({ text: `Average submission fee: ${money(insights.avgSubmissionFee, currency)}.` });
  }
  bullets.push({ text: `Selection rate: ${insights.selectionRate}% of submissions have been selected.` });

  return (
    <SectionCard
      title="Festival Insights"
      subtitle="What's actually moving the needle, not just raw numbers"
      icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
    >
      <ul className="space-y-2.5">
        {bullets.map((b, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
            <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${b.tone === "warn" ? "bg-amber-500" : "bg-[#1cac78]"}`} />
            <span>{b.text}</span>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
