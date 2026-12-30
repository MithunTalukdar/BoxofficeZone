import { creator } from "@/lib/creators";

interface ProfileContactProps {
  creator: creator;
}

export default function ProfileContact({ creator }: ProfileContactProps) {
  const { companyName, companyRegistrationNumber, address, postalCode, email, phone } = creator;

  if (!companyName && !companyRegistrationNumber && !address && !postalCode && !email && !phone) return null;

  return (
    <div className="space-y-6">
      {/* Section Header (Outside the Card) */}
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 flex items-center justify-center text-primary shrink-0">
          <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        </div>
        <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white flex items-baseline gap-2">
          <span>Organization & Contact</span>
        </h2>
      </div>

      {/* Card Container */}
      <div className="glass backdrop-blur-md bg-white/40 dark:bg-slate-900/20 border border-slate-200/50 dark:border-slate-800/40 rounded-lg p-6 sm:p-8 transition-all duration-300 hover:shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          {companyName && (
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 flex items-center justify-center text-blue-500 shrink-0 mt-0.5">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Company Name</h4>
                <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">{companyName}</p>
              </div>
            </div>
          )}

          {companyRegistrationNumber && (
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 flex items-center justify-center text-indigo-500 shrink-0 mt-0.5">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Company Registration No.</h4>
                <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">{companyRegistrationNumber}</p>
              </div>
            </div>
          )}

          {(address || postalCode) && (
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 flex items-center justify-center text-emerald-500 shrink-0 mt-0.5">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Address</h4>
                <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">{[address, postalCode].filter(Boolean).join(", ")}</p>
              </div>
            </div>
          )}

          {email && (
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 flex items-center justify-center text-purple-500 shrink-0 mt-0.5">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Email Address</h4>
                <a href={`mailto:${email}`} className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline mt-0.5 block">{email}</a>
              </div>
            </div>
          )}

          {phone && (
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 flex items-center justify-center text-amber-500 shrink-0 mt-0.5">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.94.725l.548 2.2a1 1 0 01-.321.988l-1.305.98a10.582 10.582 0 004.872 4.872l.98-1.305a1 1 0 01.988-.321l2.2.548a1 1 0 01.725.94V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </div>
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Phone Number</h4>
                <a href={`tel:${phone.replace(/\s+/g, '')}`} className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5 block hover:underline">{phone}</a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
