import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

/* ── Icons ── */
function IconShield() {
  return (
    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
function IconStar() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2l2 7h7l-5.5 4 2 7L12 17l-5.5 3 2-7L3 9h7l2-7z" />
    </svg>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white mb-2 flex items-center gap-2.5">
      {children}
    </h2>
  );
}

const DEFAULT_FROM = "#0177cf";
const DEFAULT_TO = "#014a80";

export default function FestivalAccreditation({ fest }: { fest: Festival }) {
  const t = usePageDict(pageDictionaries).accreditation;
  const accreditations = fest.accreditations ?? [];

  if (accreditations.length === 0) return null;

  return (
    <div>
      <SectionTitle>
        <IconShield /> <span>{t.title}</span>
      </SectionTitle>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">{t.subtitle}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {accreditations.map((a, i) => {
          const from = a.accentFrom || DEFAULT_FROM;
          const to = a.accentTo || DEFAULT_TO;
          const gradient = `linear-gradient(to bottom right, ${from}, ${to})`;
          return (
            <div
              key={`${a.title}-${i}`}
              className="relative flex items-center gap-3 px-3.5 py-3 rounded-xl border-2 overflow-hidden"
              style={{ borderColor: `${from}99`, backgroundColor: `${from}14` }}
            >
              {/* Gradient accent bar */}
              <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl" style={{ background: gradient }} />
              {/* Logo bubble */}
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-white shadow-lg overflow-hidden"
                style={{ background: gradient }}
              >
                {a.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.logo} alt={a.title} className="w-full h-full object-cover" />
                ) : (
                  <IconStar />
                )}
              </div>
              {/* Text */}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-black leading-tight text-slate-900 dark:text-white">{a.title}</p>
                {a.subtitle && <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{a.subtitle}</p>}
              </div>
              {/* Verified check */}
              <div
                className="w-5 h-5 rounded-full border-2 border-transparent flex items-center justify-center shrink-0"
                style={{ background: gradient }}
              >
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
