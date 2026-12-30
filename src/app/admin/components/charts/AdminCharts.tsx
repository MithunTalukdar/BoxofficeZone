"use client";

// Plain inline-SVG chart primitives — no charting library in this project
// (see OrgMyTicketsPanel's DonutGauge for the established convention).
// Colors follow the dataviz skill's validated categorical order (blue →
// orange → aqua) rather than the site's brand hues, since these three read
// almost identically to the existing blue/amber/green anyway.

import { useEffect, useRef, useState } from "react";

export const SERIES_COLORS = [
  { stroke: "stroke-[#2a78d6] dark:stroke-[#3987e5]", fill: "fill-[#2a78d6]/10 dark:fill-[#3987e5]/10", dot: "bg-[#2a78d6] dark:bg-[#3987e5]", dotFill: "fill-[#2a78d6] dark:fill-[#3987e5]" },
  { stroke: "stroke-[#eb6834] dark:stroke-[#d95926]", fill: "fill-[#eb6834]/10 dark:fill-[#d95926]/10", dot: "bg-[#eb6834] dark:bg-[#d95926]", dotFill: "fill-[#eb6834] dark:fill-[#d95926]" },
  { stroke: "stroke-[#1baf7a] dark:stroke-[#199e70]", fill: "fill-[#1baf7a]/10 dark:fill-[#199e70]/10", dot: "bg-[#1baf7a] dark:bg-[#199e70]", dotFill: "fill-[#1baf7a] dark:fill-[#199e70]" },
];

function compact(n: number) {
  return Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

function moneyCompact(n: number) {
  return `$${compact(n)}`;
}

// Bucket labels can be a full date ("2026-08-20"), a month ("2026-08"), or
// a bare year ("2026") when the caller passed week/month/year granularity —
// pad each out to a parseable date before formatting rather than assuming
// day-granularity everywhere.
function formatDay(iso: string) {
  if (iso.length === 4) return iso; // year bucket — already the label
  const full = iso.length === 7 ? `${iso}-01` : iso;
  const opts: Intl.DateTimeFormatOptions = iso.length === 7 ? { month: "short", year: "2-digit", timeZone: "UTC" } : { month: "short", day: "numeric", timeZone: "UTC" };
  return new Date(`${full}T00:00:00Z`).toLocaleDateString(undefined, opts);
}

/**
 * Measures a wrapper element's real CSS pixel width so the SVG below it can
 * set that as both its viewBox width AND its `width` attribute — i.e. 1
 * viewBox unit = 1 real CSS pixel, always. Without this, an SVG sized via
 * `width:100%; height:auto` with a small fixed viewBox (e.g. 760) scales
 * *everything* — including text set via `font-size` — up by whatever ratio
 * the container ends up wider than the viewBox, which is why axis labels
 * and dates were rendering oversized on wide dashboard cards.
 */
function useContainerWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(Math.max(1, Math.round(el.getBoundingClientRect().width)));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function niceMax(n: number) {
  if (n <= 0) return 10;
  const exp = Math.floor(Math.log10(n));
  const base = 10 ** exp;
  const frac = n / base;
  const niceFrac = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
  return niceFrac * base;
}

/** Tiny single-path trend line for a stat tile — sequential blue, no axes. */
export function Sparkline({ data, width = 88, height = 28 }: { data: number[]; width?: number; height?: number }) {
  if (data.length < 2 || data.every(v => v === data[0])) {
    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
        <line x1={0} y1={height / 2} x2={width} y2={height / 2} strokeWidth={2} strokeLinecap="round" className="stroke-slate-200 dark:stroke-slate-700" />
      </svg>
    );
  }
  const max = Math.max(...data);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const stepX = width / (data.length - 1);
  const points = data.map((v, i) => [i * stepX, height - 2 - ((v - min) / range) * (height - 4)] as const);
  const path = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [lastX, lastY] = points[points.length - 1];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <path d={path} fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="stroke-[#2a78d6] dark:stroke-[#3987e5]" />
      <circle cx={lastX} cy={lastY} r={2.5} className="fill-[#2a78d6] dark:fill-[#3987e5]" />
    </svg>
  );
}

type AreaSeries = { name: string; data: number[] };

/**
 * Overlaid (not stacked) 30-day area chart — up to 3 series sharing one $
 * axis, legend + crosshair tooltip. Deliberately not stacked: a cumulative
 * layer with a $0 contribution draws its line exactly on top of the layer
 * below it, so whichever series paints last visually masks the real one.
 */
export function AreaTrendChart({ days, series, formatValue = moneyCompact }: { days: string[]; series: AreaSeries[]; formatValue?: (n: number) => string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [wrapRef, W] = useContainerWidth(760);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const H = 100;
  const padL = 40;
  const padR = 8;
  const padT = 10;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const n = days.length;

  if (n === 0) {
    return (
      <div className="flex items-center justify-center h-[100px] text-xs text-slate-400 font-bold">
        No data for this range
      </div>
    );
  }

  const max = niceMax(Math.max(...series.flatMap(ser => ser.data), 1));
  const x = (i: number) => padL + (n === 1 ? 0 : (i / (n - 1)) * plotW);
  const y = (v: number) => padT + plotH - (v / max) * plotH;

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const frac = (e.clientX - rect.left) / rect.width;
    const idx = Math.round(frac * (n - 1));
    setHoverIdx(Math.min(n - 1, Math.max(0, idx)));
  };

  const gridSteps = [0, 0.5, 1];
  const xLabelIdx = [0, Math.floor((n - 1) / 2), n - 1];

  return (
    <div ref={wrapRef}>
      <svg
        ref={svgRef}
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className="block"
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {gridSteps.map(g => (
          <g key={g}>
            <line x1={padL} x2={W - padR} y1={y(max * g)} y2={y(max * g)} strokeWidth={1} className="stroke-slate-100 dark:stroke-slate-800" />
            <text x={padL - 8} y={y(max * g)} textAnchor="end" dominantBaseline="middle" className="fill-slate-400 text-[9px] font-bold">
              {formatValue(max * g)}
            </text>
          </g>
        ))}

        {series.map((ser, k) => {
          const topPts = days.map((_, i) => [x(i), y(ser.data[i])] as const);
          const baseline = padT + plotH;
          const areaPath =
            topPts.map(([px, py], i) => `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ") +
            ` L${x(n - 1).toFixed(1)},${baseline.toFixed(1)} L${x(0).toFixed(1)},${baseline.toFixed(1)} Z`;
          const linePath = topPts.map(([px, py], i) => `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
          const color = SERIES_COLORS[k % SERIES_COLORS.length];
          return (
            <g key={ser.name}>
              <path d={areaPath} className={color.fill} stroke="none" />
              <path d={linePath} fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={color.stroke} />
              {/* End-dot direct label — the mark spec's "value at the end" for
                  a line, always visible (not just on hover) so the chart's
                  headline number reads at a glance. */}
              <circle cx={x(n - 1)} cy={y(ser.data[n - 1])} r={3} className={`${color.dotFill} stroke-white dark:stroke-black`} strokeWidth={2} />
            </g>
          );
        })}

        {xLabelIdx.map(i => (
          <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-slate-400 text-[9px] font-bold">
            {formatDay(days[i])}
          </text>
        ))}

        {hoverIdx !== null && (
          <g>
            <line x1={x(hoverIdx)} x2={x(hoverIdx)} y1={padT} y2={H - padB} strokeWidth={1} className="stroke-slate-300 dark:stroke-slate-600" strokeDasharray="3,3" />
            {series.map((ser, k) => (
              <circle key={ser.name} cx={x(hoverIdx)} cy={y(ser.data[hoverIdx])} r={3.5} className={`${SERIES_COLORS[k % SERIES_COLORS.length].dotFill} stroke-white dark:stroke-black`} strokeWidth={2} />
            ))}
          </g>
        )}
      </svg>

      {hoverIdx !== null && (
        <div className="text-xs mb-2 -mt-1 px-3 py-2 rounded-lg glass inline-block">
          <p className="font-black text-slate-700 dark:text-slate-200 mb-1">{formatDay(days[hoverIdx])}</p>
          {series.map((ser, k) => (
            <p key={ser.name} className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span className={`w-2 h-2 rounded-full shrink-0 ${SERIES_COLORS[k % SERIES_COLORS.length].dot}`} />
              {ser.name}: <span className="font-bold text-slate-700 dark:text-slate-200">{formatValue(ser.data[hoverIdx])}</span>
            </p>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 mt-1">
        {series.map((ser, k) => (
          <span key={ser.name} className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${SERIES_COLORS[k % SERIES_COLORS.length].dot}`} />
            {ser.name}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Single-hue line chart for one measure (e.g. New Users) — never dual-axis. */
export function MiniLineChart({ days, data, formatValue = (n: number) => compact(n) }: { days: string[]; data: number[]; formatValue?: (n: number) => string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [wrapRef, W] = useContainerWidth(360);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const H = 64;
  const padL = 28;
  const padR = 8;
  const padT = 8;
  const padB = 20;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const n = data.length;
  const max = niceMax(Math.max(...data, 1));
  const x = (i: number) => padL + (n === 1 ? 0 : (i / (n - 1)) * plotW);
  const y = (v: number) => padT + plotH - (v / max) * plotH;

  const points = data.map((v, i) => [x(i), y(v)] as const);
  const linePath = points.map(([px, py], i) => `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
  const areaPath = linePath + ` L${x(n - 1).toFixed(1)},${(H - padB).toFixed(1)} L${x(0).toFixed(1)},${(H - padB).toFixed(1)} Z`;

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const frac = (e.clientX - rect.left) / rect.width;
    const idx = Math.round(frac * (n - 1));
    setHoverIdx(Math.min(n - 1, Math.max(0, idx)));
  };

  const gridSteps = [0, 0.5, 1];

  return (
    <div ref={wrapRef} className="relative">
      <svg ref={svgRef} width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" onMouseMove={handleMove} onMouseLeave={() => setHoverIdx(null)}>
        {gridSteps.map(g => (
          <g key={g}>
            <line x1={padL} x2={W - padR} y1={y(max * g)} y2={y(max * g)} strokeWidth={1} className="stroke-slate-100 dark:stroke-slate-800" />
            <text x={padL - 6} y={y(max * g)} textAnchor="end" dominantBaseline="middle" className="fill-slate-400 text-[9px] font-bold">
              {formatValue(max * g)}
            </text>
          </g>
        ))}

        <path d={areaPath} className="fill-[#2a78d6]/10 dark:fill-[#3987e5]/10" stroke="none" />
        <path d={linePath} fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="stroke-[#2a78d6] dark:stroke-[#3987e5]" />

        {/* Single series → a direct end-value label is unambiguous, per the
            mark spec ("lines → value at the end"). */}
        <circle cx={x(n - 1)} cy={y(data[n - 1])} r={3} className="fill-[#2a78d6] dark:fill-[#3987e5] stroke-white dark:stroke-black" strokeWidth={2} />
        <text x={x(n - 1) - 6} y={Math.max(padT + 8, y(data[n - 1]) - 6)} textAnchor="end" className="fill-slate-700 dark:fill-slate-200 text-[10px] font-black">
          {formatValue(data[n - 1])}
        </text>

        <text x={x(0)} y={H - 4} textAnchor="start" className="fill-slate-400 text-[9px] font-bold">{formatDay(days[0])}</text>
        <text x={x(n - 1)} y={H - 4} textAnchor="end" className="fill-slate-400 text-[9px] font-bold">{formatDay(days[n - 1])}</text>

        {hoverIdx !== null && (
          <g>
            <line x1={x(hoverIdx)} x2={x(hoverIdx)} y1={padT} y2={H - padB} strokeWidth={1} className="stroke-slate-300 dark:stroke-slate-600" strokeDasharray="3,3" />
            <circle cx={x(hoverIdx)} cy={y(data[hoverIdx])} r={3.5} className="fill-[#2a78d6] dark:fill-[#3987e5] stroke-white dark:stroke-black" strokeWidth={2} />
          </g>
        )}
      </svg>
      {hoverIdx !== null && (
        <div className="text-xs px-2.5 py-1.5 rounded-lg glass inline-block">
          <span className="font-black text-slate-700 dark:text-slate-200">{formatDay(days[hoverIdx])}: </span>
          <span className="font-bold text-slate-500 dark:text-slate-400">{formatValue(data[hoverIdx])}</span>
        </div>
      )}
    </div>
  );
}

/**
 * Shared bar-row mark: an 8px track with a 4px-rounded data-end (square at
 * the baseline, per the mark spec — never a full pill), the value at the
 * tip, and a hover wash on the row so it reads as a mark you can point at
 * even though there's no crosshair on a categorical axis.
 */
function BarRow({ label, value, max, formatValue, barClassName = "bg-[#2a78d6] dark:bg-[#3987e5]" }: { label: string; value: number; max: number; formatValue: (n: number) => string; barClassName?: string }) {
  const pct = Math.max(2, (value / max) * 100);
  return (
    <div className="group -mx-2 px-2 py-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
      <div className="flex items-center justify-between gap-3 mb-1">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate" title={label}>{label}</span>
        <span className="text-xs font-black text-slate-700 dark:text-slate-200 shrink-0 tabular-nums">{formatValue(value)}</span>
      </div>
      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden" style={{ borderRadius: "1px 4px 4px 1px" }}>
        <div
          className={`h-full transition-all duration-500 group-hover:brightness-110 ${barClassName}`}
          style={{ width: `${pct}%`, borderRadius: "1px 4px 4px 1px" }}
        />
      </div>
    </div>
  );
}

/** Sequential single-hue horizontal bars — replaces a plain text list. */
export function HorizontalBarChart({ items }: { items: { name: string; count: number }[] }) {
  const max = Math.max(...items.map(i => i.count), 1);
  return (
    <div className="space-y-1">
      {items.map(item => (
        <BarRow key={item.name} label={item.name} value={item.count} max={max} formatValue={n => n.toLocaleString()} />
      ))}
    </div>
  );
}

/** Generic bar chart for N ranked categories (top festivals, top genres,
 * ...) — same BarRow mark as HorizontalBarChart, with a custom value
 * formatter (counts vs. money). */
export function BarChart({ items, formatValue = (n: number) => n.toLocaleString() }: { items: { label: string; value: number }[]; formatValue?: (n: number) => string }) {
  const max = niceMax(Math.max(...items.map(i => i.value), 1));
  return (
    <div className="space-y-1">
      {items.map(item => (
        <BarRow key={item.label} label={item.label} value={item.value} max={max} formatValue={formatValue} />
      ))}
    </div>
  );
}

/** Part-to-whole segmented bar (free / pro / premium) — preferred over a pie. */
export function TierBar({ label, free, pro, premium }: { label: string; free: number; pro: number; premium: number }) {
  return (
    <StackedBar
      label={label}
      segments={[
        { key: "free", label: "Free", value: free, className: "bg-slate-300 dark:bg-slate-600" },
        { key: "pro", label: "Pro", value: pro, className: "bg-[#2a78d6] dark:bg-[#3987e5]" },
        { key: "premium", label: "Premium", value: premium, className: "bg-[#eb6834] dark:bg-[#d95926]" },
      ]}
    />
  );
}

/** Part-to-whole segmented bar for an arbitrary set of named categories
 * (e.g. revenue/expense breakdowns). A 2px surface gap separates every
 * segment (the mark spec's "surface gap", not a stroke) and each segment
 * carries its own hover tooltip with the exact value. */
export function StackedBar({ label, segments }: { label?: string; segments: { key: string; label: string; value: number; className: string }[] }) {
  const total = segments.reduce((s, seg) => s + seg.value, 0) || 1;
  return (
    <div>
      {label && <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{label}</p>}
      <div className="h-3.5 w-full rounded-md overflow-hidden flex gap-0.5 bg-slate-100 dark:bg-slate-800">
        {segments.filter(s => s.value > 0).map(s => (
          <div
            key={s.key}
            className={`h-full ${s.className} transition-all duration-500 hover:brightness-110`}
            style={{ width: `${(s.value / total) * 100}%` }}
            title={`${s.label}: ${s.value.toLocaleString()}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4 mt-2.5">
        {segments.map(s => (
          <span key={s.key} className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <span className={`w-2 h-2 rounded-full shrink-0 ${s.className}`} />
            {s.label} <span className="text-slate-700 dark:text-slate-200 font-black tabular-nums">{s.value.toLocaleString()}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Ranked leaderboard row list — a mini inline bar behind rank + label +
 * value, for "top N" reports (festivals, categories, genres). */
export function RankedTable({ items, formatValue = (n: number) => n.toLocaleString() }: { items: { label: string; sublabel?: string; value: number }[]; formatValue?: (n: number) => string }) {
  const max = Math.max(...items.map(i => i.value), 1);
  const RANK_ACCENT = ["text-[#eda100] dark:text-[#c98500]", "text-slate-400", "text-[#eb6834] dark:text-[#d95926]"];
  return (
    <div className="space-y-1">
      {items.map((item, i) => (
        <div key={item.label} className="relative flex items-center gap-3 py-2 px-2.5 rounded-lg overflow-hidden transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40">
          <div
            className="absolute inset-y-0 left-0 bg-[#2a78d6]/8 dark:bg-[#3987e5]/10 transition-all duration-500"
            style={{ width: `${(item.value / max) * 100}%`, borderRadius: "8px 2px 2px 8px" }}
          />
          <span className={`relative text-xs font-black w-5 shrink-0 ${i < 3 ? RANK_ACCENT[i] : "text-slate-400"}`}>{i + 1}</span>
          <div className="relative min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate">{item.label}</p>
            {item.sublabel && <p className="text-[10px] text-slate-400 truncate">{item.sublabel}</p>}
          </div>
          <span className="relative text-sm font-black text-[#2a78d6] dark:text-[#3987e5] shrink-0 tabular-nums">{formatValue(item.value)}</span>
        </div>
      ))}
    </div>
  );
}

// Sequential blue ramp (light-surface steps, per the dataviz skill's
// validated palette) — quantized into 5 bins rather than a continuous
// opacity guess, so every cell's shade maps to a real, comparable step.
const SEQUENTIAL_BLUE_STEPS = ["#cde2fb", "#9ec5f4", "#5598e7", "#2a78d6", "#184f95"];
const SEQUENTIAL_BLUE_STEPS_DARK = ["#184f95", "#1c5cab", "#256abf", "#3987e5", "#86b6ef"];

/**
 * Ranked country grid shaded by relative intensity — deliberately not a
 * literal geographic map (no geo-coordinates in the schema and no map
 * library in this project). Reads as a heatmap via quantized sequential
 * color steps without needing map tiles or lat/lng data.
 */
export function CountryHeatGrid({ items, formatValue = (n: number) => n.toLocaleString() }: { items: { country: string; value: number }[]; formatValue?: (n: number) => string }) {
  const max = Math.max(...items.map(i => i.value), 1);
  const stepFor = (v: number) => Math.min(SEQUENTIAL_BLUE_STEPS.length - 1, Math.floor((v / max) * SEQUENTIAL_BLUE_STEPS.length));
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
      {items.map(item => {
        const step = stepFor(item.value);
        const dark = step >= 3; // darkest two steps need white text for contrast
        return (
          <div
            key={item.country}
            className="rounded-lg p-3 border border-slate-100 dark:border-slate-800/60 transition-transform hover:scale-[1.02] bg-[var(--cell-bg)] dark:bg-[var(--cell-bg-dark)]"
            style={{ "--cell-bg": SEQUENTIAL_BLUE_STEPS[step], "--cell-bg-dark": SEQUENTIAL_BLUE_STEPS_DARK[step] } as React.CSSProperties}
            title={`${item.country}: ${formatValue(item.value)}`}
          >
            <p className={`text-xs font-bold truncate ${dark ? "text-white" : "text-slate-800"}`}>{item.country}</p>
            <p className={`text-lg font-black tabular-nums ${dark ? "text-white" : "text-slate-900"}`}>{formatValue(item.value)}</p>
          </div>
        );
      })}
    </div>
  );
}
