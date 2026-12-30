import { OrgNavSection } from "../types";
import { SectionCard } from "./shared";

export default function TaskCenter({
  tasks,
  onNavigate,
}: {
  tasks: { label: string; count: number; action: OrgNavSection }[];
  onNavigate?: (section: OrgNavSection) => void;
}) {
  const icon = <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>;

  if (tasks.length === 0) {
    return (
      <SectionCard title="Task Center" icon={icon}>
        <p className="text-sm text-slate-500 dark:text-slate-400">You&apos;re all caught up — no open tasks right now.</p>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Task Center" icon={icon}>
      <ul className="space-y-2">
        {tasks.map((t, i) => {
          const urgent = t.count >= 5;
          return (
            <li key={i}>
              <button
                onClick={() => onNavigate?.(t.action)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg border transition-colors text-left ${
                  urgent
                    ? "border-[#e22635]/25 hover:border-[#e22635]/50 bg-[#e22635]/5 hover:bg-[#e22635]/10"
                    : "border-slate-200 dark:border-slate-800 hover:border-primary/40 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                }`}
              >
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{t.label}</span>
                <span className={`px-2 py-0.5 rounded-md text-xs font-black shrink-0 ${urgent ? "bg-[#e22635]/10 text-[#e22635]" : "bg-primary/10 text-accent"}`}>{t.count}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}
