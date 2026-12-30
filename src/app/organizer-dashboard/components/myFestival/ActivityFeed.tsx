import { SectionCard } from "./shared";

export default function ActivityFeed({ activity }: { activity: { dateLabel: string | null; text: string }[] }) {
  const icon = <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>;

  if (activity.length === 0) {
    return (
      <SectionCard title="Activity Feed" icon={icon}>
        <p className="text-sm text-slate-500 dark:text-slate-400">No activity yet — this fills up as submissions, tickets, and reviews come in.</p>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Activity Feed" icon={icon}>
      <ul className="space-y-3 max-h-96 overflow-y-auto overflow-x-hidden">
        {activity.map((a, i) => (
          <li key={i} className="flex items-start gap-3 text-sm p-2 -mx-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
            <div className="min-w-0">
              <p className="text-slate-700 dark:text-slate-300">{a.text}</p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">{a.dateLabel}</p>
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
