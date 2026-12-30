import { SectionCard } from "./shared";

type TimelineItem = { label: string; dateLabel: string | null; state: "past" | "current" | "upcoming" };

const DOT_STYLES: Record<TimelineItem["state"], string> = {
  past: "bg-[#1cac78] border-[#1cac78]",
  current: "bg-primary border-primary ring-4 ring-primary/20",
  upcoming: "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700",
};

export default function TimelinePanel({ timeline }: { timeline: TimelineItem[] }) {
  return (
    <SectionCard
      title="Festival Timeline"
      icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>}
    >
      <ol className="flex items-start overflow-x-auto pb-2 -mx-1 px-1">
        {timeline.map((item, i) => (
          <li key={i} className="flex items-start shrink-0" style={{ width: 160 }}>
            <div className="flex flex-col items-center w-full">
              <div className="flex items-center w-full">
                <span className={`h-0.5 flex-1 ${i === 0 ? "opacity-0" : item.state === "upcoming" ? "bg-slate-200 dark:bg-slate-800" : "bg-[#1cac78]"}`} />
                <span className={`w-4 h-4 rounded-full border-2 shrink-0 ${DOT_STYLES[item.state]}`} />
                <span
                  className={`h-0.5 flex-1 ${
                    i === timeline.length - 1
                      ? "opacity-0"
                      : timeline[i + 1].state === "upcoming" && item.state === "upcoming"
                        ? "bg-slate-200 dark:bg-slate-800"
                        : item.state !== "upcoming"
                          ? "bg-[#1cac78]"
                          : "bg-slate-200 dark:bg-slate-800"
                  }`}
                />
              </div>
              <p className={`text-xs font-bold text-center mt-2 px-1 ${item.state === "upcoming" ? "text-slate-400 dark:text-slate-500" : "text-slate-900 dark:text-white"}`}>
                {item.label}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">{item.dateLabel ?? "TBD"}</p>
            </div>
          </li>
        ))}
      </ol>
    </SectionCard>
  );
}
