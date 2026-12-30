"use client";

import { useEffect, useMemo, useState } from "react";

type Unit = "day" | "week" | "month";
type Range = { startDate: string; endDate: string };

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

function toKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function startOfDay(d: Date) {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}
function addMonths(d: Date, n: number) {
  const c = new Date(d);
  c.setMonth(c.getMonth() + n);
  return c;
}
// Mirrors src/lib/server/marketing-availability.ts computeEndDate — kept in
// sync manually since one runs in the browser and one on the server.
function computeEndDate(start: Date, unit: Unit) {
  const end = new Date(start);
  if (unit === "day") end.setDate(end.getDate() + 1);
  else if (unit === "week") end.setDate(end.getDate() + 7);
  else end.setMonth(end.getMonth() + 1);
  return end;
}

export default function AvailabilityCalendar({
  serviceId, unit, slotsPerUnit, value, onChange,
}: {
  serviceId: string;
  unit: Unit;
  slotsPerUnit: number;
  value: string;
  onChange: (date: string) => void;
}) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const [viewMonth, setViewMonth] = useState(() => {
    const base = value ? new Date(value) : today;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [ranges, setRanges] = useState<Range[] | null>(null);

  useEffect(() => {
    // Wide padding so a booking that started in an adjacent month (a "month"
    // unit spans ~30 days) still shows as blocking days visible in this grid.
    const from = toKey(addMonths(viewMonth, -1));
    const to = toKey(addMonths(viewMonth, 2));
    let cancelled = false;
    fetch(`/api/v1/marketing/services/${serviceId}/booked-ranges?from=${from}&to=${to}`)
      .then((r) => r.json())
      .then((json) => { if (!cancelled) setRanges(json.data?.ranges ?? []); })
      .catch(() => { if (!cancelled) setRanges([]); });
    return () => { cancelled = true; };
  }, [serviceId, viewMonth]);

  const isAvailable = (day: Date) => {
    if (ranges === null) return null;
    const end = computeEndDate(day, unit);
    const overlapping = ranges.filter((r) => new Date(r.startDate) < end && new Date(r.endDate) > day).length;
    return overlapping < slotsPerUnit;
  };

  const monthLabel = viewMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const firstWeekday = viewMonth.getDay();
  const daysInMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => new Date(viewMonth.getFullYear(), viewMonth.getMonth(), i + 1))];

  const canGoPrev = addMonths(viewMonth, -1) >= new Date(today.getFullYear(), today.getMonth(), 1);

  return (
    <div className="w-[272px] shrink-0">
      <div className="flex items-center justify-between mb-2">
        <button type="button" disabled={!canGoPrev} onClick={() => setViewMonth((m) => addMonths(m, -1))}
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
        </button>
        <p className="text-xs font-black text-slate-800 dark:text-white">{monthLabel}</p>
        <button type="button" onClick={() => setViewMonth((m) => addMonths(m, 1))}
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>

      <div className="grid grid-cols-7 gap-0.5 mb-0.5">
        {WEEKDAYS.map((w, i) => (
          <div key={i} className="text-center text-[9px] font-black text-slate-400 uppercase py-0.5">{w}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;
          const key = toKey(day);
          const isPast = day < today;
          const available = isPast ? false : isAvailable(day);
          const isSelected = key === value;
          const disabled = isPast || available === false;

          return (
            <button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => onChange(key)}
              title={isPast ? "Past date" : available === false ? "Fully booked" : "Available"}
              className={`relative w-8 h-8 rounded-md text-[11px] font-bold flex items-center justify-center transition-all
                ${isSelected
                  ? "bg-primary text-white shadow-sm"
                  : disabled
                    ? "text-slate-300 dark:text-slate-700 cursor-not-allowed"
                    : available === null
                      ? "text-slate-400 dark:text-slate-500"
                      : "text-slate-700 dark:text-slate-200 hover:bg-primary/10 hover:text-accent"}`}
            >
              {day.getDate()}
              {!isPast && available === false && !isSelected && (
                <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-red-400" />
              )}
              {!isPast && available === true && !isSelected && (
                <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-emerald-400" />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3 mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
        <span className="flex items-center gap-1 text-[9px] font-bold text-slate-400"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Available</span>
        <span className="flex items-center gap-1 text-[9px] font-bold text-slate-400"><span className="w-1.5 h-1.5 rounded-full bg-red-400" /> Booked</span>
        <span className="flex items-center gap-1 text-[9px] font-bold text-slate-400"><span className="w-1.5 h-1.5 rounded-full bg-primary" /> Selected</span>
      </div>
    </div>
  );
}
