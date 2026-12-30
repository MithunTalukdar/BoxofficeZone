import assert from "node:assert/strict";
import test from "node:test";
import { annualSavings, displayRates, planCurrencyForCountry, planMoney, PLAN_DISPLAY_SYMBOLS } from "../src/lib/plan-display";
import { isSupportedCurrency } from "../src/lib/currency";
import { detectVisitorCountry, planRateSnapshot } from "../src/lib/server/geo-currency";

const regions = {
  US: "USD", BE: "EUR", GB: "GBP", JP: "JPY", CA: "CAD", AU: "AUD", AE: "AED", KR: "KRW",
  IN: "INR", SG: "SGD", ZA: "ZAR", BR: "BRL", CN: "CNY", CH: "CHF", HK: "HKD", MY: "MYR",
};

test("all 16 plan display options map independently of payment currencies", () => {
  const rates = displayRates(Object.fromEntries(Object.values(regions).map(code => [code, 2])));
  assert.deepEqual(Object.keys(rates), Object.values(regions));
  for (const [region, code] of Object.entries(regions)) {
    assert.equal(planCurrencyForCountry(region.toLowerCase(), rates), code);
    assert.ok(planMoney(3.5, code, rates[code]).startsWith(PLAN_DISPLAY_SYMBOLS[code]));
  }
  for (const code of ["CNY", "CHF", "HKD", "MYR"]) assert.equal(isSupportedCurrency(code), false);
  assert.equal(planMoney(1, "JPY", 150.1), "¥150");
  assert.equal(planMoney(1, "KRW", 1400.2), "₩1400");
  assert.equal(planMoney(4.75, "INR", 80), "₹380.00");
});

test("invalid rates, unavailable regions and missing quotes stay in USD", () => {
  const rates = displayRates({ USD: 9, INR: 0, EUR: -1, CNY: Infinity, CAD: NaN, CHF: "3", ABC: 4 });
  assert.deepEqual(rates, { USD: 1 });
  for (const country of ["IN", "BE", "XX", "", null]) assert.equal(planCurrencyForCountry(country, rates), "USD");
});

test("annual savings use the configured monthly equivalent for each plan", () => {
  assert.equal(annualSavings({ monthly: 20, annual: 17 }), 15);
  assert.equal(annualSavings({ monthly: 10, annual: 8 }), 20);
  assert.equal(annualSavings({ monthly: 0, annual: 0 }), 0);
  assert.equal(annualSavings({ monthly: 5, annual: 8 }), 0);
});

test("one snapshot for all rates, cache expiry and offline refresh", async t => {
  const now = 1700000000000;
  const clock = t.mock.method(Date, "now", () => now);
  const request = t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    if (String(input).includes("ipwho.is")) return Response.json({ success: true, country_code: "BE" });
    return Response.json({ result: "success", rates: { EUR: 0.9, INR: 80 } });
  });
  const country = await detectVisitorCountry(new Headers({ "cf-connecting-ip": "192.0.2.1" }));
  const first = await planRateSnapshot();
  assert.equal(planCurrencyForCountry(country, displayRates(first?.rates)), "EUR");
  assert.equal(first?.fetchedAt, now);
  await planRateSnapshot();
  assert.equal(request.mock.callCount(), 2);
  clock.mock.mockImplementation(() => now + 6 * 60 * 60 * 1000);
  request.mock.mockImplementation(async () => { throw new Error("offline"); });
  assert.equal(await planRateSnapshot(), null);
});

test("language switches map to exact default currency with USD fallback, and boz_currency overrides geo IP", async (t) => {
  const {
    DISPLAY_CURRENCIES,
    LOCALE_DEFAULT_CURRENCY,
    currencyForLocale,
    convertDisplayAmount,
    formatDisplayMoney,
  } = await import("../src/lib/display-currency");
  const {
    readPreferredCurrencyFromHeaders,
    resolveCountryFallbackCurrency,
    resolveCurrencyContext,
  } = await import("../src/lib/server/geo-currency");

  assert.equal(DISPLAY_CURRENCIES.length, 16);
  assert.equal(currencyForLocale("ja"), "JPY");
  assert.equal(currencyForLocale("ko"), "KRW");
  assert.equal(currencyForLocale("zh"), "CNY");
  assert.equal(currencyForLocale("ms"), "MYR");
  assert.equal(currencyForLocale("de"), "EUR");
  assert.equal(currencyForLocale("fr"), "EUR");
  assert.equal(currencyForLocale("es"), "EUR");
  assert.equal(currencyForLocale("pt-BR"), "BRL");
  assert.equal(currencyForLocale("ar"), "AED");
  assert.equal(currencyForLocale("en"), "USD");
  // Languages whose local currencies aren't in the 16 list fall back to USD.
  assert.equal(currencyForLocale("tr"), "USD");
  assert.equal(currencyForLocale("ru"), "USD");
  assert.equal(currencyForLocale("unknown-locale"), "USD");
  assert.equal(Object.keys(LOCALE_DEFAULT_CURRENCY).length, 12);

  // Continental Europe fallback + unsupported -> null (caller defaults to USD).
  assert.equal(resolveCountryFallbackCurrency("BE"), "EUR");
  assert.equal(resolveCountryFallbackCurrency("PL"), "EUR");
  assert.equal(resolveCountryFallbackCurrency("IN"), "INR");
  assert.equal(resolveCountryFallbackCurrency("JP"), "JPY");
  assert.equal(resolveCountryFallbackCurrency("BD"), null);

  // Cross-currency conversion (e.g. INR -> JPY, USD -> INR, missing rate -> unchanged).
  const rates = { USD: 1, INR: 80, JPY: 160, EUR: 0.9 };
  const inrToJpy = convertDisplayAmount(100, "INR", "JPY", rates);
  assert.equal(inrToJpy.currency, "JPY");
  assert.equal(inrToJpy.converted, true);
  assert.equal(formatDisplayMoney(inrToJpy.amount, inrToJpy.currency), "¥200");
  const usdToInr = convertDisplayAmount(10, "USD", "INR", rates);
  assert.equal(formatDisplayMoney(usdToInr.amount, usdToInr.currency), "₹800.00");
  const missing = convertDisplayAmount(25, "USD", "MYR", rates);
  assert.equal(missing.converted, false);
  assert.equal(missing.currency, "USD");

  // Header cookie parsing & deterministic USD default regardless of geo IP.
  assert.equal(readPreferredCurrencyFromHeaders(new Headers({ cookie: "boz_currency=jpy" })), "JPY");
  assert.equal(readPreferredCurrencyFromHeaders(new Headers({ cookie: "boz_locale=ja" })), "JPY");
  assert.equal(readPreferredCurrencyFromHeaders(new Headers({ cookie: "boz_locale=tr" })), "USD");
  assert.equal(readPreferredCurrencyFromHeaders(new Headers({ cookie: "boz_currency=INVALID" })), null);

  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    if (String(input).includes("ipwho.is")) return Response.json({ success: true, country_code: "IN" });
    return Response.json({ result: "success", rates: { JPY: 160, EUR: 0.9, INR: 80 } });
  });
  const defaultCtx = await resolveCurrencyContext(
    new Headers({ "cf-connecting-ip": "192.0.2.10" }),
    "USD",
  );
  assert.equal(defaultCtx.visitorCurrency, "USD");
  assert.equal(defaultCtx.rate, 1);

  const localeJaCtx = await resolveCurrencyContext(
    new Headers({ "cf-connecting-ip": "192.0.2.10", cookie: "boz_locale=ja" }),
    "USD",
  );
  assert.equal(localeJaCtx.visitorCurrency, "JPY");
  assert.equal(localeJaCtx.rate, 160);

  const overrideCtx = await resolveCurrencyContext(
    new Headers({ "cf-connecting-ip": "192.0.2.10", cookie: "boz_currency=EUR" }),
    "USD",
  );
  assert.equal(overrideCtx.visitorCurrency, "EUR");
  assert.equal(overrideCtx.rate, 0.9);
});
