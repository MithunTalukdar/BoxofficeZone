import { SectionCard } from "./shared";

export default function RecommendationsPanel({ recommendations }: { recommendations: string[] }) {
  const icon = <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>;

  if (recommendations.length === 0) {
    return (
      <SectionCard title="Festival Recommendations" accent="#1cac78" icon={icon}>
        <p className="text-sm text-slate-500 dark:text-slate-400">Nothing urgent right now — your festival is in good shape.</p>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Festival Recommendations" accent="#f59e0b" icon={icon}>
      <ul className="space-y-2.5">
        {recommendations.map((text, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
            <svg viewBox="0 0 24 24" className="w-4 h-4 mt-0.5 shrink-0 text-amber-500" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376C1.83 17.007 2.914 19 4.652 19h14.696c1.738 0 2.822-1.993 1.955-3.874L13.951 4.126a1.5 1.5 0 00-2.702 0L2.697 15.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
