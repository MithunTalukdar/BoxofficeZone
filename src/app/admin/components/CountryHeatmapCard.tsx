"use client";

import { Globe } from "lucide-react";

export default function CountryHeatmapCard({
  countries,
}: {
  countries: Array<{ name: string; count: number }>;
}) {
  if (!countries.length) return null;
  const max = Math.max(...countries.map((c) => c.count), 1);

  return (
    <div className="glass rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-cyan-500" />
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Global Country Heatmap
          </p>
        </div>
        <span className="text-[10px] font-bold text-slate-400">
          {countries.length} regions
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
        {countries.slice(0, 20).map((c) => {
          const intensity = Math.max(0.14, c.count / max);
          return (
            <div
              key={c.name}
              style={{
                background: `linear-gradient(135deg, rgba(109,40,217,${(intensity * 0.55).toFixed(2)}), rgba(6,182,212,${(intensity * 0.4).toFixed(2)}))`,
              }}
              className="rounded-xl border border-violet-400/25 p-3 transition-transform hover:scale-[1.03]"
            >
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{c.name}</p>
              <p className="mt-1 text-lg font-black tabular-nums text-slate-900 dark:text-white">
                {c.count}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
