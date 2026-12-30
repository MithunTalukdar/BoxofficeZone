"use client";

import { formatEventSchedule, type Attendee } from "./types";

function IconCheck() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export default function AttendeeCard({
  attendee: a,
  onCheckIn,
  onArchive,
}: {
  attendee: Attendee;
  onCheckIn: () => void;
  // Archives the order (or restores it, when already archived).
  onArchive?: () => void;
}) {
  const fullyCheckedIn = a.checkedInCount >= a.quantity && a.quantity > 0;

  return (
    <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/20 p-4 space-y-3">
      <div className="min-w-0">
        <p className="text-[10px] font-mono text-slate-400">{a.bookingRef}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <p className="font-bold text-sm text-slate-800 dark:text-white truncate">{a.buyerName}</p>
          {a.isCreator && (
            <span className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-primary/10 text-accent">Creator</span>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500 truncate">{a.buyerEmail}</p>

      <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
        <span className="truncate">{a.ticketType}</span>
        <span className="shrink-0 text-slate-400">{formatEventSchedule(a)}</span>
      </div>
      {a.venueName && <p className="text-xs text-slate-500 truncate">Venue: {a.venueName}</p>}
      {onArchive && (
        <button type="button" onClick={onArchive} className="text-[11px] font-bold text-slate-500 hover:text-accent transition-colors">
          {a.archivedAt ? "Restore from archive" : "Archive"}
        </button>
      )}

      <button
        type="button"
        onClick={onCheckIn}
        disabled={a.status !== "Confirmed" && a.status !== "Partially Refunded"}
        className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 ${
          fullyCheckedIn
            ? "bg-[#1cac78] text-white"
            : a.checkedInCount > 0
            ? "bg-amber-500 text-white"
            : "bg-primary text-white"
        }`}
      >
        {fullyCheckedIn && <IconCheck />}
        {fullyCheckedIn ? "Checked In" : `${a.checkedInCount}/${a.quantity} Checked In`}
      </button>
    </div>
  );
}
