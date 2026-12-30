"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  useOrganizerTransactions, getPayoutSummary, buildPayouts, parseAmount, formatCurrency,
  COMMISSION_RATE, MIN_PAYOUT_THRESHOLD, getMonthKey,
} from "./orgTransactionsShared";
import type { OrgNavSection } from "./types";
import Skeleton from "./Skeleton";

/* ── palette (brand blue + supporting hues, readable in both themes) ── */
const C = {
  blue: "#0177cf",
  emerald: "#0ca37a",
  amber: "#f59e0b",
  red: "#ef4444",
  violet: "#7c5cff",
  slate: "#94a3b8",
};

type RefundRow = { date: string; amount: string; status: string; approval: string; refundType: string };
type ExpenseRow = { date: string; type: string; amount: number; status: string };

/** Monthly payouts are issued within the first 7 days of the following month. */
function nextPayoutDate(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), 7);
  if (now.getDate() > 7) d.setMonth(d.getMonth() + 1);
  return d;
}
const fmtDate = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
function monthShort(key: string) {
  const [y, m] = key.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("en-US", { month: "short" });
}
function money(n: number) {
  return n < 0 ? `-$${Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 0 })}`
    : `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}
function moneyCompact(n: number) {
  const a = Math.abs(n);
  const s = a >= 1000 ? `$${(a / 1000).toFixed(a >= 10000 ? 0 : 1)}k` : `$${a.toFixed(0)}`;
  return n < 0 ? `-${s}` : s;
}
function pctDelta(cur: number, prev: number): number | null {
  if (prev === 0) return cur === 0 ? 0 : null;
  return ((cur - prev) / Math.abs(prev)) * 100;
}

export default function OrgFinanceOverviewPanel({ onNavigate }: { onNavigate?: (s: OrgNavSection) => void }) {
  const { transactions, loading: txnLoading, loadError: txnError, reload: reloadTxns } = useOrganizerTransactions();
  const [refunds, setRefunds] = useState<RefundRow[]>([]);
  const [refundsLoading, setRefundsLoading] = useState(true);
  const [expenseRows, setExpenseRows] = useState<ExpenseRow[]>([]);
  const [expensesLoading, setExpensesLoading] = useState(true);
  const [walletDebt, setWalletDebt] = useState(0);
  const [debtLoading, setDebtLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadExtras = () => {
    setRefundsLoading(true);
    setExpensesLoading(true);
    setDebtLoading(true);
    setLoadError("");
    const errs: string[] = [];
    const note = (msg: string) => {
      errs.push(msg);
      setLoadError(errs.join(" "));
    };
    fetch("/api/v1/organizer/refunds")
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error(j?.error?.message ?? "Couldn't load refunds.");
        setRefunds(j?.data ?? []);
      })
      .catch((err) => {
        setRefunds([]);
        note(err instanceof Error && err.message ? err.message : "Couldn't load refunds.");
      })
      .finally(() => setRefundsLoading(false));
    fetch("/api/v1/organizer/expenses")
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error(j?.error?.message ?? "Couldn't load expenses.");
        setExpenseRows(j?.data ?? []);
      })
      .catch((err) => {
        setExpenseRows([]);
        note(err instanceof Error && err.message ? err.message : "Couldn't load expenses.");
      })
      .finally(() => setExpensesLoading(false));
    fetch("/api/v1/organizer/membership")
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error(j?.error?.message ?? "Couldn't load wallet balance.");
        setWalletDebt(j?.data?.walletDebt ?? 0);
      })
      .catch((err) => {
        setWalletDebt(0);
        note(err instanceof Error && err.message ? err.message : "Couldn't load wallet balance.");
      })
      .finally(() => setDebtLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(loadExtras, 0);
    return () => clearTimeout(t);
  }, []);

  const loading = txnLoading || refundsLoading || expensesLoading || debtLoading;

  const m = useMemo(() => {
    const summary = getPayoutSummary(transactions);
    const grossRevenue = summary.grossRevenue;
    const commission = summary.commission;

    // Outgoing money — from the dedicated Payments & Expenses ledger so this
    // figure matches that page exactly. Refunded/failed rows carry amount 0.
    const expenses = expenseRows.reduce((s, e) => s + (e.amount || 0), 0);

    const refundedAmount = refunds.filter((r) => r.status === "Refunded").reduce((s, r) => s + parseAmount(r.amount), 0);
    const refundRequestsTotal = refunds.length;
    const refundRequestsPending = refunds.filter((r) => r.approval === "Pending").length;

    const netIncome = grossRevenue - commission - expenses - refundedAmount;

    // Available / pending payout balance — same math as the Payouts page.
    const { payouts: settledPayouts, pendingBalance: collectedPending } = buildPayouts(transactions, "monthly");
    const settledRevenue = settledPayouts.reduce((s, p) => {
      const x = getPayoutSummary(p.transactions);
      return s + (x.grossRevenue - x.commission);
    }, 0);
    let available = Math.round((settledRevenue - walletDebt) * 100) / 100;
    let pending = Math.round(collectedPending * 100) / 100;
    if (available < 0) { pending = Math.round((pending + available) * 100) / 100; available = 0; }
    const totalBalance = available + Math.max(0, pending);

    // Revenue by source / expenses by category
    const revenueByType = Array.from(summary.byType.entries())
      .map(([type, info]) => ({ label: type, amount: info.received }))
      .filter((r) => r.amount > 0).sort((a, b) => b.amount - a.amount);

    const expenseMap = new Map<string, number>();
    for (const e of expenseRows) {
      if (!(e.amount > 0)) continue;
      expenseMap.set(e.type, (expenseMap.get(e.type) ?? 0) + e.amount);
    }
    const expensesByType = Array.from(expenseMap.entries())
      .map(([label, amount]) => ({ label, amount })).filter((r) => r.amount > 0).sort((a, b) => b.amount - a.amount);

    // Last 6 months — revenue / expense / commission / net / refunds / refund count
    const now = new Date();
    const keys: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    const idxOf = new Map(keys.map((k, i) => [k, i]));
    const rev = Array(6).fill(0), exp = Array(6).fill(0), refAmt = Array(6).fill(0), refCnt = Array(6).fill(0), comm = Array(6).fill(0);
    for (const t of transactions) {
      const i = idxOf.get(getMonthKey(t.date));
      if (i === undefined || t.status === "Refunded") continue;
      // revenue side only — expenses come from the expenses ledger below
      if (["Submission Fees", "Ticket Sales", "Donations"].includes(t.type)) {
        const amount = parseAmount(t.amount);
        rev[i] += amount;
        // Real BoxOfficeZone fee for ticket sales; flat estimate elsewhere.
        comm[i] += t.type === "Ticket Sales" && t.platformFee != null ? t.platformFee : amount * COMMISSION_RATE;
      }
    }
    for (const e of expenseRows) {
      const i = idxOf.get(getMonthKey(e.date));
      if (i === undefined || !(e.amount > 0)) continue;
      exp[i] += e.amount;
    }
    for (const r of refunds) {
      const i = idxOf.get(getMonthKey(r.date));
      if (i === undefined) continue;
      refCnt[i] += 1;
      if (r.status === "Refunded") refAmt[i] += parseAmount(r.amount);
    }
    const net = rev.map((x, i) => x - comm[i] - exp[i] - refAmt[i]);
    const months = keys.map((k, i) => ({ key: k, label: monthShort(k), revenue: rev[i], expense: exp[i], net: net[i] }));

    const series = {
      revenue: rev, expense: exp, commission: comm, net, refundAmount: refAmt, refundCount: refCnt,
    };
    const d = {
      revenue: pctDelta(rev[5], rev[4]),
      net: pctDelta(net[5], net[4]),
      commission: pctDelta(comm[5], comm[4]),
      expense: pctDelta(exp[5], exp[4]),
      refundAmount: pctDelta(refAmt[5], refAmt[4]),
      refundCount: pctDelta(refCnt[5], refCnt[4]),
    };

    const hasBalance = totalBalance > 0 || grossRevenue > 0;
    const netKept = Math.max(0, grossRevenue - commission - expenses - refundedAmount);

    return {
      grossRevenue, commission, expenses, refundedAmount, refundRequestsTotal, refundRequestsPending,
      netIncome, available, pending, totalBalance, revenueByType, expensesByType, months, series, d,
      hasBalance, netKept,
    };
  }, [transactions, refunds, expenseRows, walletDebt]);

  const payoutDate = nextPayoutDate();
  const availPct = m.totalBalance > 0 ? (m.available / m.totalBalance) * 100 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Finance Overview</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Every dollar in and out of your festival account — revenue, platform commission, your own spend, refunds, and what&apos;s queued for payout.
        </p>
      </div>

      {(txnError || loadError) && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/70 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <span className="font-semibold">{[txnError, loadError].filter(Boolean).join(" ")}</span>
          <button type="button" onClick={() => { reloadTxns(); loadExtras(); }} className="px-3 py-1 rounded-lg border border-red-200 dark:border-red-800 font-bold hover:bg-red-100/60 dark:hover:bg-red-900/30 shrink-0">Retry</button>
        </div>
      )}

      {/* ── Payout hero ── */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/15 dark:border-primary/25 bg-gradient-to-br from-primary/[0.07] via-white to-white dark:from-primary/[0.12] dark:via-slate-900 dark:to-slate-900 p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-8 items-center">
          {loading ? (
            <Skeleton className="h-[168px] w-[168px] rounded-full mx-auto lg:mx-0" />
          ) : (
            <DonutGauge
              percent={availPct}
              centerValue={moneyCompact(m.totalBalance)}
              centerLabel="Total balance"
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-5">
            <HeroStat
              loading={loading} tone="emerald" label="Available for payout"
              value={money(m.available)}
              hint={walletDebt > 0 ? `After $${walletDebt.toFixed(2)} wallet debt` : walletDebt < 0 ? `Incl. $${Math.abs(walletDebt).toFixed(2)} credit` : "Cleared & ready"}
            />
            <HeroStat
              loading={loading} tone={m.pending < 0 ? "red" : "amber"} label="Pending balance"
              value={money(m.pending)}
              hint={m.pending < 0 ? "Debt exceeds collected revenue" : `$${MIN_PAYOUT_THRESHOLD} min. to release`}
            />
            <HeroStat
              loading={loading} tone="blue" label="Next payout date"
              value={m.hasBalance ? fmtDate(payoutDate) : "—"}
              hint={m.hasBalance ? "Monthly · first 7 days" : "Nothing queued yet"}
            />
            {!loading && m.hasBalance && (
              <div className="sm:col-span-3 flex items-center gap-3 rounded-xl bg-white/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 px-4 py-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-accent shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-bold text-slate-900 dark:text-white">{money(m.available)}</span> lands on{" "}
                  <span className="font-bold text-slate-900 dark:text-white">{fmtDate(payoutDate)}</span>
                  {m.pending > 0 && <> · <span className="font-bold text-amber-600 dark:text-amber-400">{money(m.pending)}</span> still clearing</>}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── KPI cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <KpiCard loading={loading} icon="cash" tone="blue" label="Gross Revenue" value={money(m.grossRevenue)}
          sub="Submission fees · tickets · donations" delta={m.d.revenue} spark={m.series.revenue} good="up" />
        <KpiCard loading={loading} icon="trend" tone="emerald" label="Net Income" value={money(m.netIncome)}
          sub="After BoxOfficeZone fee, expenses & refunds" delta={m.d.net} spark={m.series.net} good="up" />
        <KpiCard loading={loading} icon="cut" tone="violet" label="BoxOfficeZone Fee" value={money(-m.commission)}
          sub="Charged on gross revenue" delta={m.d.commission} spark={m.series.commission} good="down" />
        <KpiCard loading={loading} icon="wallet" tone="red" label="Payments / Expenses" value={money(-m.expenses)}
          sub="Memberships, services, prize payouts" delta={m.d.expense} spark={m.series.expense} good="down" />
        <KpiCard loading={loading} icon="undo" tone="amber" label="Refunded Amount" value={money(-m.refundedAmount)}
          sub="Returned to buyers & submitters" delta={m.d.refundAmount} spark={m.series.refundAmount} good="down" />
        <KpiCard loading={loading} icon="doc" tone="slate" label="Refund Requests" value={String(m.refundRequestsTotal)}
          sub={m.refundRequestsPending > 0 ? `${m.refundRequestsPending} awaiting approval` : "None pending approval"}
          delta={m.d.refundCount} spark={m.series.refundCount} good="down" isCount />
      </div>

      {/* ── Cash flow + composition ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-bold text-slate-800 dark:text-white">Cash Flow</h2>
            <div className="flex items-center gap-3 text-[11px] font-bold text-slate-400">
              <Legend color={C.blue} label="Revenue" />
              <Legend color={C.red} label="Expenses" />
              <Legend color={C.emerald} label="Net" />
            </div>
          </div>
          <p className="text-xs text-slate-400 mb-4">Last 6 months</p>
          {loading ? <Skeleton className="h-52 w-full" /> : <CashFlowChart months={m.months} />}
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6">
          <h2 className="font-bold text-slate-800 dark:text-white mb-1">Where Your Revenue Goes</h2>
          <p className="text-xs text-slate-400 mb-4">Share of gross revenue</p>
          {loading ? (
            <Skeleton className="h-52 w-full" />
          ) : m.grossRevenue === 0 ? (
            <p className="text-sm text-slate-400 py-16 text-center">No revenue recorded yet.</p>
          ) : (
            <CompositionDonut
              total={m.grossRevenue}
              segments={[
                { label: "Net kept", value: m.netKept, color: C.emerald },
                { label: "Commission", value: m.commission, color: C.violet },
                { label: "Expenses", value: m.expenses, color: C.red },
                { label: "Refunds", value: m.refundedAmount, color: C.amber },
              ]}
            />
          )}
        </div>
      </div>

      {/* ── Breakdowns ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <BreakdownCard title="Revenue by Source" loading={loading} rows={m.revenueByType} color={C.blue} empty="No revenue recorded yet." />
        <BreakdownCard title="Expenses by Category" loading={loading} rows={m.expensesByType} color={C.red} empty="No expenses recorded yet." />
      </div>

      {/* ── Income statement ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6">
        <h2 className="font-bold text-slate-800 dark:text-white mb-4">Income Statement</h2>
        {loading ? (
          <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-7 w-full" />)}</div>
        ) : (
          <div className="text-sm">
            <StatementRow label="Gross Revenue" amount={m.grossRevenue} positive />
            <StatementRow label="BoxOfficeZone Fee" amount={-m.commission} />
            <StatementRow label="Payments & Expenses" amount={-m.expenses} />
            <StatementRow label="Refunds Issued" amount={-m.refundedAmount} />
            <div className={`flex items-center justify-between mt-3 rounded-xl px-4 py-3 ${m.netIncome < 0 ? "bg-red-500/5 border border-red-500/15" : "bg-emerald-500/5 border border-emerald-500/15"}`}>
              <span className="font-black text-slate-900 dark:text-white uppercase text-xs tracking-widest">Net Income</span>
              <span className={`text-xl font-black tabular-nums ${m.netIncome < 0 ? "text-red-500" : "text-emerald-600 dark:text-emerald-400"}`}>{formatCurrency(m.netIncome)}</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Quick links ── */}
      {onNavigate && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {([
            { id: "transactions", label: "All transactions", desc: "Full revenue & expense ledger", icon: "list" },
            { id: "payouts", label: "Payout history", desc: "Every payout you've received", icon: "bank" },
            { id: "refunds", label: "Refund requests", desc: "Approve & track refunds", icon: "undo" },
          ] as const).map((l) => (
            <button key={l.id} onClick={() => onNavigate(l.id)}
              className="group flex items-center gap-3 text-left rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-4 hover:border-primary/50 hover:shadow-md hover:shadow-primary/5 transition-all bg-white dark:bg-slate-900">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-accent shrink-0 group-hover:scale-105 transition-transform">
                <Icon name={l.icon} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800 dark:text-white group-hover:text-accent transition-colors">{l.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{l.desc}</p>
              </div>
              <svg className="w-4 h-4 text-slate-300 dark:text-slate-600 ml-auto shrink-0 group-hover:text-accent group-hover:translate-x-0.5 transition-all" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ══ chart + card primitives ═══════════════════════════════ */

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="w-2.5 h-2.5 rounded-sm" style={{ background: color }} />
      {label}
    </span>
  );
}

const TONE: Record<string, { text: string; bg: string; ring: string }> = {
  blue: { text: "text-accent", bg: "bg-primary/10", ring: C.blue },
  emerald: { text: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-500/10", ring: C.emerald },
  amber: { text: "text-amber-500", bg: "bg-amber-500/10", ring: C.amber },
  red: { text: "text-red-500", bg: "bg-red-500/10", ring: C.red },
  violet: { text: "text-violet-500", bg: "bg-violet-500/10", ring: C.violet },
  slate: { text: "text-slate-700 dark:text-slate-200", bg: "bg-slate-500/10", ring: C.slate },
};

/** Radial "how much of my balance is ready" gauge with a gradient ring. */
function DonutGauge({ percent, centerValue, centerLabel, size = 168, strokeWidth = 16 }: {
  percent: number; centerValue: string; centerLabel: string; size?: number; strokeWidth?: number;
}) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = circ * (1 - clamped / 100);
  return (
    <div className="relative shrink-0 mx-auto lg:mx-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id="finGauge" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0177cf" />
            <stop offset="100%" stopColor="#0ca37a" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={strokeWidth} className="stroke-slate-100 dark:stroke-slate-800" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#finGauge)" strokeWidth={strokeWidth}
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset .7s cubic-bezier(.4,0,.2,1)" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{centerLabel}</span>
        <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">{centerValue}</span>
        <span className="mt-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">{Math.round(clamped)}% ready</span>
      </div>
    </div>
  );
}

function HeroStat({ label, value, hint, tone, loading }: { label: string; value: string; hint: string; tone: string; loading: boolean }) {
  const t = TONE[tone] ?? TONE.blue;
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: t.ring }} />
        <p className="text-[11px] font-black text-slate-400 uppercase tracking-wide">{label}</p>
      </div>
      {loading ? (
        <><Skeleton className="h-7 w-24 mb-1.5" /><Skeleton className="h-3 w-20" /></>
      ) : (
        <>
          <p className={`text-xl font-black tabular-nums ${t.text}`}>{value}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{hint}</p>
        </>
      )}
    </div>
  );
}

function KpiCard({ label, value, sub, tone, icon, delta, spark, good, loading, isCount = false }: {
  label: string; value: string; sub: string; tone: string; icon: string;
  delta: number | null; spark: number[]; good: "up" | "down"; loading: boolean; isCount?: boolean;
}) {
  const t = TONE[tone] ?? TONE.blue;
  const positive = delta != null && ((good === "up" && delta >= 0) || (good === "down" && delta <= 0));
  return (
    <div className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
      <span className="absolute left-0 top-0 h-full w-1" style={{ background: t.ring }} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-2.5">
            <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${t.bg} ${t.text} shrink-0`}><Icon name={icon} /></span>
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-wide leading-tight">{label}</p>
          </div>
          {loading ? (
            <><Skeleton className="h-7 w-24 mb-2" /><Skeleton className="h-3 w-32" /></>
          ) : (
            <>
              <p className={`text-2xl font-black tabular-nums ${t.text}`}>{value}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{sub}</p>
            </>
          )}
        </div>
        {!loading && (
          <div className="flex flex-col items-end gap-2 shrink-0">
            <MiniSpark data={spark} color={t.ring} />
            {delta != null && (
              <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-black ${positive ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-red-500/10 text-red-500"}`}>
                <svg className={`w-2.5 h-2.5 ${delta < 0 ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
                {Math.abs(delta).toFixed(0)}%
              </span>
            )}
            {!isCount && delta == null && <span className="text-[10px] font-bold text-slate-300 dark:text-slate-600">new</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function MiniSpark({ data, color, w = 72, h = 26 }: { data: number[]; color: string; w?: number; h?: number }) {
  if (data.length < 2 || data.every((v) => v === data[0])) {
    return <svg width={w} height={h}><line x1={0} y1={h / 2} x2={w} y2={h / 2} stroke={color} strokeOpacity={0.25} strokeWidth={2} strokeLinecap="round" /></svg>;
  }
  const min = Math.min(...data, 0);
  const max = Math.max(...data);
  const range = max - min || 1;
  const sx = w / (data.length - 1);
  const pts = data.map((v, i) => [i * sx, h - 2 - ((v - min) / range) * (h - 4)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${w},${h} L0,${h} Z`;
  const id = `sp${color.replace("#", "")}`;
  return (
    <svg width={w} height={h} className="overflow-visible">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.28} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={2.5} fill={color} />
    </svg>
  );
}

/* smooth Catmull-Rom path */
function smoothPath(pts: [number, number][]) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

function CashFlowChart({ months }: { months: { key: string; label: string; revenue: number; expense: number; net: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const W = 520, H = 210, padL = 44, padR = 12, padT = 12, padB = 28;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const n = months.length;

  const vals = months.flatMap((mo) => [mo.revenue, mo.expense, mo.net]);
  const rawMax = Math.max(...vals, 1);
  const rawMin = Math.min(...vals, 0);
  const niceMax = Math.ceil(rawMax / 100) * 100 || 100;
  const niceMin = rawMin < 0 ? Math.floor(rawMin / 100) * 100 : 0;
  const span = niceMax - niceMin || 1;
  const x = (i: number) => padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => padT + plotH - ((v - niceMin) / span) * plotH;

  const rp = months.map((mo, i) => [x(i), y(mo.revenue)] as [number, number]);
  const ep = months.map((mo, i) => [x(i), y(mo.expense)] as [number, number]);
  const np = months.map((mo, i) => [x(i), y(mo.net)] as [number, number]);
  const revLine = smoothPath(rp);
  const revArea = `${revLine} L ${x(n - 1)} ${padT + plotH} L ${x(0)} ${padT + plotH} Z`;

  const grid = [0, 0.25, 0.5, 0.75, 1];
  const move = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const frac = (e.clientX - rect.left) / rect.width;
    setHover(Math.min(n - 1, Math.max(0, Math.round(frac * (n - 1)))));
  };

  return (
    <div className="relative">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="w-full block" onMouseMove={move} onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="cfRev" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.blue} stopOpacity={0.22} /><stop offset="100%" stopColor={C.blue} stopOpacity={0} />
          </linearGradient>
        </defs>
        {grid.map((g) => {
          const gv = niceMin + span * (1 - g);
          return (
            <g key={g}>
              <line x1={padL} x2={W - padR} y1={padT + plotH * g} y2={padT + plotH * g} className="stroke-slate-100 dark:stroke-slate-800" strokeWidth={1} />
              <text x={padL - 8} y={padT + plotH * g} textAnchor="end" dominantBaseline="middle" className="fill-slate-400 text-[9px] font-bold">{moneyCompact(gv)}</text>
            </g>
          );
        })}
        {niceMin < 0 && <line x1={padL} x2={W - padR} y1={y(0)} y2={y(0)} className="stroke-slate-300 dark:stroke-slate-600" strokeWidth={1} />}

        <path d={revArea} fill="url(#cfRev)" />
        <path d={revLine} fill="none" stroke={C.blue} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        <path d={smoothPath(ep)} fill="none" stroke={C.red} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <path d={smoothPath(np)} fill="none" stroke={C.emerald} strokeWidth={2} strokeDasharray="1 4" strokeLinecap="round" />

        {months.map((mo, i) => (
          <text key={mo.key} x={x(i)} y={H - 8} textAnchor="middle" className={`text-[10px] font-bold ${hover === i ? "fill-slate-700 dark:fill-slate-200" : "fill-slate-400"}`}>{mo.label}</text>
        ))}

        {hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + plotH} className="stroke-slate-300 dark:stroke-slate-600" strokeWidth={1} strokeDasharray="3 3" />
            {[["rev", rp, C.blue], ["exp", ep, C.red], ["net", np, C.emerald]].map(([k, pp, col]) => {
              const p = (pp as [number, number][])[hover];
              return <circle key={k as string} cx={p[0]} cy={p[1]} r={3.5} fill={col as string} className="stroke-white dark:stroke-slate-900" strokeWidth={2} />;
            })}
          </g>
        )}
      </svg>
      {hover != null && (
        <div className="absolute top-1 left-1/2 -translate-x-1/2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 shadow-lg px-3 py-2 text-xs pointer-events-none">
          <p className="font-black text-slate-700 dark:text-slate-200 mb-1">{months[hover].label}</p>
          {[["Revenue", months[hover].revenue, C.blue], ["Expenses", months[hover].expense, C.red], ["Net", months[hover].net, C.emerald]].map(([l, v, c]) => (
            <p key={l as string} className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full" style={{ background: c as string }} />
              {l as string}: <span className="font-bold text-slate-700 dark:text-slate-200">{formatCurrency(v as number)}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

function CompositionDonut({ total, segments }: { total: number; segments: { label: string; value: number; color: string }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const size = 190, sw = 26, r = (size - sw) / 2, circ = 2 * Math.PI * r;
  const shown = segments.filter((s) => s.value > 0);
  const sum = shown.reduce((a, s) => a + s.value, 0) || 1;
  const arcs = shown.map((s, i) => {
    const offset = shown.slice(0, i).reduce((a, p) => a + (p.value / sum) * circ, 0);
    return { ...s, dash: (s.value / sum) * circ, offset };
  });
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={sw} className="stroke-slate-100 dark:stroke-slate-800" />
          {arcs.map((s, i) => (
            <circle key={s.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color}
              strokeWidth={hover === i ? sw + 4 : sw}
              strokeDasharray={`${s.dash} ${circ - s.dash}`} strokeDashoffset={-s.offset}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
              style={{ transition: "stroke-width .2s", cursor: "pointer" }} />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {hover != null ? (
            <>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{shown[hover].label}</span>
              <span className="text-lg font-black text-slate-900 dark:text-white tabular-nums">{formatCurrency(shown[hover].value)}</span>
              <span className="text-[11px] font-bold text-slate-400">{Math.round((shown[hover].value / sum) * 100)}%</span>
            </>
          ) : (
            <>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Gross</span>
              <span className="text-lg font-black text-slate-900 dark:text-white tabular-nums">{moneyCompact(total)}</span>
            </>
          )}
        </div>
      </div>
      <div className="w-full space-y-1.5">
        {segments.map((s) => {
          const si = shown.indexOf(s);
          return (
          <div key={s.label}
            onMouseEnter={() => si >= 0 && setHover(si)}
            onMouseLeave={() => setHover(null)}
            className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
            <span className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: s.color }} />{s.label}
            </span>
            <span className="text-xs font-bold text-slate-800 dark:text-white tabular-nums">
              {formatCurrency(s.value)}
              <span className="text-slate-400 font-medium ml-1.5">{total > 0 ? Math.round((s.value / total) * 100) : 0}%</span>
            </span>
          </div>
          );
        })}
      </div>
    </div>
  );
}

function BreakdownCard({ title, rows, color, empty, loading }: {
  title: string; rows: { label: string; amount: number }[]; color: string; empty: string; loading: boolean;
}) {
  const total = rows.reduce((s, r) => s + r.amount, 0);
  const max = Math.max(...rows.map((r) => r.amount), 1);
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-slate-800 dark:text-white">{title}</h2>
        {!loading && rows.length > 0 && <span className="text-xs font-black text-slate-800 dark:text-white tabular-nums">{formatCurrency(total)}</span>}
      </div>
      {loading ? (
        <div className="space-y-3.5">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-slate-400 py-8 text-center">{empty}</p>
      ) : (
        <div className="space-y-3.5">
          {rows.map((r) => (
            <div key={r.label} className="group">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-300 truncate pr-2">{r.label}</span>
                <span className="font-bold text-slate-800 dark:text-white tabular-nums shrink-0">
                  {formatCurrency(r.amount)}
                  <span className="text-slate-400 font-medium ml-1.5">{total > 0 ? Math.round((r.amount / total) * 100) : 0}%</span>
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className="h-full rounded-full transition-all duration-500 group-hover:brightness-110" style={{ width: `${Math.max(3, (r.amount / max) * 100)}%`, background: color }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatementRow({ label, amount, positive = false }: { label: string; amount: number; positive?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
      <span className="text-slate-600 dark:text-slate-400">{label}</span>
      <span className={`font-bold tabular-nums ${positive ? "text-emerald-600 dark:text-emerald-400" : amount < 0 ? "text-red-500" : "text-slate-700 dark:text-slate-200"}`}>
        {amount < 0 ? "−" : positive ? "+" : ""}{formatCurrency(Math.abs(amount)).replace("-", "")}
      </span>
    </div>
  );
}

/* ── icon set ── */
function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    cash: "M12 8c-1.657 0-3 .672-3 1.5S10.343 11 12 11s3 .672 3 1.5-1.343 1.5-3 1.5m0-6V6m0 8v2m0-10c1.11 0 2.08.402 2.599 1M9.401 15c.52.598 1.488 1 2.599 1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
    trend: "M13 7h8m0 0v8m0-8l-8 8-4-4-6 6",
    cut: "M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z",
    wallet: "M3 10h18M7 15h1m4 0h6m-9 4h9a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
    undo: "M3 10h10a5 5 0 010 10h-3m-7-6l-3 3m0 0l3 3m-3-3h13",
    doc: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
    list: "M4 6h16M4 10h16M4 14h16M4 18h16",
    bank: "M3 10h18M5 6l7-3 7 3M4 10v8m16-8v8M9 14v3m6-3v3M4 21h16",
  };
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d={paths[name] ?? paths.doc} />
    </svg>
  );
}
