import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { getCurrencySymbol } from "@/lib/currency";

// Reusable entrance animation for cards — staggered by index via `custom`.
export const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, delay: i * 0.05, ease: "easeOut" as const },
  }),
};

export function AnimatedCard({ index = 0, className = "", children }: { index?: number; className?: string; children: ReactNode }) {
  return (
    <motion.div
      custom={index}
      initial="hidden"
      animate="visible"
      variants={fadeUp}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SectionCard({
  title,
  subtitle,
  sample,
  action,
  icon,
  accent = "#0177cf",
  children,
}: {
  title: string;
  subtitle?: string;
  sample?: boolean;
  action?: ReactNode;
  icon?: ReactNode;
  accent?: string;
  children: ReactNode;
}) {
  return (
    <div className="glass rounded-xl p-5 sm:p-6 hover:shadow-lg transition-shadow duration-300">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-start gap-3">
          {icon && (
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{ color: accent, backgroundColor: `${accent}1a` }}
            >
              {icon}
            </span>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
              {sample && <SampleTag />}
            </div>
            {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export function SampleTag() {
  return (
    <span
      title="No live data source yet — shown as sample content"
      className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide bg-slate-400/10 text-slate-500 dark:text-slate-400 border border-slate-400/20"
    >
      Sample
    </span>
  );
}

export function StatTile({
  label,
  value,
  onClick,
  accent = "text-accent",
  urgent = false,
}: {
  label: string;
  value: string | number;
  onClick?: () => void;
  accent?: string;
  urgent?: boolean;
}) {
  const Comp = onClick ? motion.button : motion.div;
  // Long formatted values (e.g. "$821,800.00") don't fit at text-2xl in a
  // 5-column tile grid — shrink the font instead of truncating so the full
  // number stays visible rather than getting cut off with an ellipsis.
  const valueStr = String(value);
  const sizeClass =
    valueStr.length <= 4 ? "text-2xl" :
    valueStr.length <= 7 ? "text-xl" :
    valueStr.length <= 10 ? "text-lg" :
    "text-base";
  return (
    <Comp
      onClick={onClick}
      whileHover={onClick ? { scale: 1.03 } : undefined}
      whileTap={onClick ? { scale: 0.98 } : undefined}
      className={`border rounded-xl p-4 text-center transition-colors min-w-0 ${
        urgent
          ? "border-[#e22635]/30 bg-[#e22635]/5 hover:border-[#e22635]/50"
          : `border-slate-200 dark:border-slate-800 ${onClick ? "hover:border-primary/40" : ""}`
      }`}
    >
      <span className={`block ${sizeClass} font-black whitespace-nowrap ${urgent ? "text-[#e22635]" : accent}`}>
        {value}
      </span>
      <p className="text-xs font-bold text-slate-700 dark:text-slate-350 mt-1">{label}</p>
    </Comp>
  );
}

// A tile that shows a ratio as a filled progress bar instead of a bare number —
// used for occupancy/selection/completion-style stats.
export function ProgressTile({
  label,
  pct,
  detail,
  accent = "#0177cf",
}: {
  label: string;
  pct: number | null | undefined;
  detail?: string;
  accent?: string;
}) {
  const value = pct == null ? null : Math.max(0, Math.min(100, pct));
  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4">
      <div className="flex items-center justify-between gap-2 mb-2">
        <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{label}</p>
        <span className="text-sm font-black shrink-0" style={{ color: accent }}>{value == null ? "—" : `${value}%`}</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value ?? 0}%` }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="h-full rounded-full"
          style={{ backgroundColor: accent }}
        />
      </div>
      {detail && <p className="text-[10px] text-slate-400 mt-1.5">{detail}</p>}
    </div>
  );
}

export const STATUS_STYLES: Record<string, string> = {
  Draft: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
  Open: "bg-[#1cac78]/10 text-[#1cac78] border-[#1cac78]/25",
  Closed: "bg-slate-500/10 text-slate-500 border-slate-500/25",
  Judging: "bg-primary/10 text-accent border-primary/25",
  Completed: "bg-violet-500/10 text-violet-500 border-violet-500/25",
  Archived: "bg-slate-400/10 text-slate-400 border-slate-400/25",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${STATUS_STYLES[status] ?? STATUS_STYLES.Draft}`}>
      {status}
    </span>
  );
}

// currency: bare ISO code or "CODE (symbol)" label, as stored on the
// festival — see src/lib/currency.ts. Every figure this formats (revenue,
// fees, payouts, …) is already in that festival's own currency, never
// USD-converted, so the symbol must match it instead of assuming "$".
export function money(n: number | null | undefined, currency?: string | null) {
  if (n === null || n === undefined) return "—";
  return `${getCurrencySymbol(currency)}${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function pctLabel(n: number | null | undefined) {
  if (n === null || n === undefined) return "—";
  return `${n}%`;
}
