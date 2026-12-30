import type { Festival } from "@/lib/data";

/* ── Icons ── */
function IconBook() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}
function IconPin() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );
}
function IconCalendar() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
function IconGlobe() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}
function IconAward() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

// function SectionTitle({ children }: { children: React.ReactNode }) {
//   return (
//     <h2 className="font-serif tracking-tight text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
//       {children}
//     </h2>
//   );
// }

// function InfoChip({ icon, label }: { icon: React.ReactNode; label: string }) {
//   return (
//     <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
//       <span className="text-slate-400 dark:text-slate-500">{icon}</span>
//       <span>{label}</span>
//     </span>
//   );
// }

export default function FestivalAbout({ fest }: { fest: Festival }) {
  return (
    <div>
      {/* <SectionTitle>
        <IconBook /> <span>About {fest.name}</span>
      </SectionTitle> */}

      {/* Description */}
      {fest.description && (
        <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed mb-8 max-w-6xl">
          {fest.description}
        </p>
      )}

      {/* Quick info chips */}
      {/* <div className="flex flex-wrap gap-2.5 mb-8">
        <InfoChip icon={<IconPin />} label={fest.location} />
        <InfoChip icon={<IconCalendar />} label={`${fest.yearsRunning} Years Running`} />
        {fest.eventYear && <InfoChip icon={<IconCalendar />} label={`Year: ${fest.eventYear}`} />}
        {fest.language && <InfoChip icon={<IconGlobe />} label={fest.language} />}
        {fest.timezone && <InfoChip icon={<IconClock />} label={fest.timezone} />}
        {fest.fromTime && fest.toTime && (
          <InfoChip icon={<IconClock />} label={`${fest.fromTime} – ${fest.toTime}`} />
        )}
        {fest.accrredited && (
          <InfoChip icon={<IconAward />} label="Academy Awards Qualifying" />
        )}
        {fest.isVerified && <InfoChip icon={<IconCheck />} label="Verified" />}
      </div> */}

      {/* Event types & tags */}
      {/* <div className="space-y-3">
        {fest.eventTypes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider w-20 shrink-0">
              Type
            </span>
            {fest.eventTypes.map((t) => (
              <span key={t} className="px-3 py-1.5 rounded-full text-xs font-semibold bg-red/10 text-red border border-red/20">
                {t}
              </span>
            ))}
          </div>
        )}
        {fest.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider w-20 shrink-0">
              Tags
            </span>
            {fest.tags.map((t) => (
              <span key={t} className="px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                {t}
              </span>
            ))}
          </div>
        )}
      </div> */}
    </div >
  );
}
