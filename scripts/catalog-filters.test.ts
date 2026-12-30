import { test } from "node:test";
import assert from "node:assert/strict";
import { initialCriteria, matchesCriteria, region, type Criteria } from "../src/lib/catalog-filters";
import { festivalData, type Festival } from "../src/lib/data";

const sample: Festival = {
  ...festivalData[0],
  location: "Mumbai, Maharashtra, India",
  yearsRunning: 6,
  eventDate: "May 14-25, 2026",
  nextDeadline: "",
  deadline: "April 10, 2026",
  categories: undefined,
};
const matches = (criteria: Partial<Criteria>, patch: Partial<Festival> = {}) =>
  matchesCriteria({ ...sample, ...patch }, { ...initialCriteria, ...criteria });

test("unfiltered events need no category or date", () => {
  assert.ok(matches({}, { eventDate: "", deadline: "" }));
  assert.ok(!matches({ date: "2026-05-01" }, { eventDate: "" }));
});

test("region, exclusion and minimum years", () => {
  assert.equal(region(sample), "India");
  assert.ok(matches({ country: "India", years: 6 }));
  assert.ok(!matches({ country: "India", outside: true }));
  assert.ok(matches({ country: "Japan", outside: true }));
  assert.ok(!matches({ years: 7 }));
});

test("compact and full date ranges include their start date", () => {
  for (const eventDate of ["May 14-25, 2026", "May 14, 2026 - May 25, 2026"]) {
    assert.ok(matches({ date: "2026-05-14", after: true }, { eventDate }));
    assert.ok(matches({ date: "2026-05-14" }, { eventDate }));
    assert.ok(!matches({ date: "2026-05-15", after: true }, { eventDate }));
  }
  assert.ok(matches({ deadline: "2026-04-10" }));
  assert.ok(!matches({ deadline: "2026-04-10" }, { nextDeadline: "May 1, 2026" }));
});

test("USD limits use numeric prices or free entry, never raw foreign amounts", () => {
  const feeData = (fee: string) => [{ name: "Film", deadlines: [{ label: "Regular", date: "", fee }] }];
  assert.ok(matches({ fee: 15 }, { currency: "USD", categories: feeData("$15.00") }));
  assert.ok(!matches({ fee: 15 }, { currency: "USD", categories: feeData("$15.50") }));
  assert.ok(!matches({ fee: 15 }, { currency: "INR", categories: feeData("10") }));
  assert.ok(matches({ fee: 0 }, { currency: "INR", categories: feeData("Free") }));
  assert.ok(!matches({ fee: 0 }));
});

test("one category must satisfy all active constraints", () => {
  const categories = [
    { name: "Short", eligibility: { runtimeType: "under", runtimeValue: "20" },
      deadlines: [{ label: "Regular", date: "", fee: "Free" }] },
    { name: "Feature", eligibility: { runtimeType: "between", runtimeValue: "60", runtimeMax: "90" } },
  ];
  assert.ok(matches({ runtime: 19, fee: 0 }, { categories }));
  assert.ok(!matches({ runtime: 20 }, { categories }));
  assert.ok(matches({ runtime: 60 }, { categories }));
  assert.ok(!matches({ runtime: 60, fee: 0 }, { categories }));
  assert.ok(!matches({ runtime: 91 }, { categories }));
});
