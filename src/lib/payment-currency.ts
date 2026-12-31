// Which currency a platform payment is shown and charged in, by payment method.
//
//  - Razorpay charges in the buyer's own region currency (INR for India, EUR in the eurozone, ...).
//  - PayPal always settles in US dollars: its buttons SDK is loaded for USD and it can't settle every
//    local currency (e.g. INR), so a PayPal payment is shown and charged in USD.
//  - "Pay Later" (wallet) is a USD ledger entry, so it is USD too.
//  - A region whose currency we don't support at all (e.g. Bangladesh) already resolves to USD before
//    this point — see currencyForCountry in src/lib/currency.ts.
export type PaymentGateway = "razorpay" | "paypal" | "stripe" | "cashfree" | "card" | "wallet";

export function currencyForGateway(regionCurrency: string, gateway: PaymentGateway | string | null | undefined): string {
  return gateway === "paypal" || gateway === "wallet" ? "USD" : regionCurrency;
}
