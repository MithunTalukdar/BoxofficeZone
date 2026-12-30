export type TicketCoupon = { code: string; discount: number; fixed: boolean };
export type TicketPayment = { bookingRef: string; amount: number; currency: string; exchangeRate: number };

const round = (value: number) => Math.round(value * 100) / 100;

export function ticketDiscount(base: number, value: number, fixed: boolean) {
  return fixed ? Math.min(value, base) : round(base * value / 100);
}

// Keep the original face prices until all line-level fees have been rounded.
// Conversion is applied independently to each displayed total.
export function ticketSummary(
  tickets: { price: number; quantity: number; feePct?: number; absorbFees?: boolean }[],
  coupon: TicketCoupon | null,
  protectedOrder: boolean,
  protectionPct: number,
  rate: number,
) {
  let face = 0;
  let fees = 0;
  for (const ticket of tickets) {
    const line = round(ticket.price * ticket.quantity);
    face += line;
    if (ticket.absorbFees === false && ticket.feePct) fees += round(line * ticket.feePct / 100);
  }
  face = round(face);
  fees = round(fees);
  const reduction = coupon ? ticketDiscount(face, coupon.discount, coupon.fixed) : 0;
  const protection = round(face * (protectionPct / 100));
  const total = round(face - reduction + fees + (protectedOrder ? protection : 0));
  return {
    basePrice: round(face * rate), platformFee: round(fees * rate),
    discount: round(reduction * rate), protectionFee: round(protection * rate),
    grandTotal: round(total * rate), free: face === 0 && total === 0,
  };
}
