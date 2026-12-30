// Platform commission rate applied when a festival has no per-festival
// override (`Festival.commissionRate`). Expressed as a percentage.
export const DEFAULT_COMMISSION_RATE = 10;

export function commissionRateFor(festivalCommissionRate: unknown): number {
  const n = festivalCommissionRate == null ? null : Number(festivalCommissionRate);
  return n != null && !Number.isNaN(n) ? n : DEFAULT_COMMISSION_RATE;
}
