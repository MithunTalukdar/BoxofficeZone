import { creator } from "@/lib/creators";

interface ProfileEducationProps {
  creator: creator;
}

export default function ProfileEducation({ creator }: ProfileEducationProps) {
  const { education = [] } = creator;

  if (education.length === 0) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 flex items-center justify-center text-primary shrink-0">
          <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M12 14l9-5-9-5-9 5 9 5z" />
            <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5zm0 0v6.5m0-6.5L6 18M6 18V9h12v9" />
          </svg>
        </div>
        <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white flex items-baseline gap-2">
          <span>Education Qualification</span>
        </h2>
      </div>

      <div className="glass backdrop-blur-md bg-white/40 dark:bg-slate-900/20 border border-slate-200/50 dark:border-slate-800/40 rounded-lg p-6 sm:p-8 transition-all duration-300 hover:shadow-xl">
        <div className="relative pl-6 border-l border-slate-200/50 dark:border-slate-800/50 space-y-8">
          {education.map((edu, index) => (
            <div key={index} className="relative group">
              <div className="absolute -left-[31px] top-1.5 w-4.5 h-4.5 rounded-full bg-white dark:bg-black border-2 border-blue-500 flex items-center justify-center transition-all duration-300 group-hover:scale-125 group-hover:bg-blue-500">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 group-hover:bg-white" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4">
                <div className="md:col-span-3">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/5 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/10">
                    {edu.year}
                  </span>
                </div>

                <div className="md:col-span-9 space-y-1">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    {edu.degree}
                    {edu.fieldOfStudy && (
                      <span className="text-slate-500 dark:text-slate-400 font-medium">
                        {" "}in {edu.fieldOfStudy}
                      </span>
                    )}
                  </h4>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {edu.institution}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
