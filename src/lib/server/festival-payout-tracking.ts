// Mirrors the organizer Payouts page's own bucketing (src/app/organizer-dashboard/
// components/orgTransactionsShared.tsx buildPayouts): monthly buckets, greedy
// accumulation, $100 minimum net-of-5%-commission threshold to "finalize" into
// a real payout. Used server-side, read-only, so the admin donations tracker
// can show each donation's payout reference (which finalized payout period it
// landed in, or "Pending" if the bucket it's part of hasn't crossed $100 yet)
// without duplicating the client-only buildPayouts implementation.
const COMMISSION_RATE = 0.05;
const MIN_PAYOUT_THRESHOLD = 100;

export type PayoutRefItem = { id: string; date: Date; amount: number };
export type PayoutReference = { status: "Pending" | "Paid"; period: string | null };

function monthKey(d: Date) {
  return d.toISOString().slice(0, 7);
}
function dayKey(d: Date) {
  return d.toISOString().slice(0, 10);
}
function formatLabel(dateISO: string) {
  return new Date(`${dateISO}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function computePayoutReferences(items: PayoutRefItem[]): Map<string, PayoutReference> {
  const byMonth = new Map<string, PayoutRefItem[]>();
  for (const item of items) {
    const key = monthKey(item.date);
    if (!byMonth.has(key)) byMonth.set(key, []);
    byMonth.get(key)!.push(item);
  }
  const monthKeysAsc = Array.from(byMonth.keys()).sort();

  const result = new Map<string, PayoutReference>();
  let bucket: PayoutRefItem[] = [];
  for (const key of monthKeysAsc) {
    bucket = bucket.concat(byMonth.get(key)!);
    const gross = bucket.reduce((sum, i) => sum + i.amount, 0);
    const net = gross - gross * COMMISSION_RATE;
    if (net >= MIN_PAYOUT_THRESHOLD) {
      const dates = bucket.map((i) => dayKey(i.date)).sort();
      const startDate = dates[0];
      const endDate = dates[dates.length - 1];
      const label = startDate === endDate ? formatLabel(startDate) : `${formatLabel(startDate)} – ${formatLabel(endDate)}`;
      for (const i of bucket) result.set(i.id, { status: "Paid", period: label });
      bucket = [];
    }
  }
  for (const i of bucket) result.set(i.id, { status: "Pending", period: null });
  return result;
}
