// Independent check of the HubSpot cost engine: every total is recomputed here
// from the published price facts, not through the engine's own code paths.
import { calculateCost } from "../lib/hubspot-pricing.ts";

const get = (r, key) => r.lines.find((l) => l.key === key)?.amount ?? NaN;
const lineSum = (r) => Math.round(r.lines.reduce((a, l) => a + l.amount, 0) * 100) / 100;

let bad = 0;
const line = (name, ok, value, unit, detail) => {
  if (!ok) bad++;
  console.log(`MEASURE ${JSON.stringify({ name, ok, value, unit, detail })}`);
};

// 1. Acceptance totals, recomputed by hand (recurring × 12 + one-off fees).
const base = { "extra-credits": "0", "ops-seats": "0", "capacity-packs": "0", "onboarding-quote": "0", "marketing-contacts": "1000" };
const cases = [
  ["us-sales-pro-annual", { "price-list": "us", hub: "sales", tier: "professional", seats: "6", billing: "annual" }, 90 * 6 * 12 + 1500],
  ["eu-pro-overage", { "price-list": "eu", hub: "sales", tier: "professional", seats: "8", billing: "annual", "extra-credits": "4000", "onboarding-quote": "3000" }, 90 * 8 * 12 + 4000 * 0.01 * 12 + 3000],
  ["uk-starter-monthly", { "price-list": "uk", tier: "starter", seats: "3", billing: "monthly" }, 9 * 3 * 12],
  ["us-marketing-pro", { "price-list": "us", hub: "marketing", tier: "professional", seats: "4", billing: "annual", "marketing-contacts": "2000" }, 800 * 12 + 3000],
  ["eu-starter-12-seats", { "price-list": "eu", tier: "starter", seats: "12", billing: "annual" }, 7 * 12 * 12],
];
const sym = { us: "USD", uk: "GBP", eu: "EUR" };
for (const [id, input, expect] of cases) {
  const r = calculateCost({ ...base, ...input });
  const lines = lineSum(r);
  line(`first year ${id}`, r.firstYear === expect && r.billed === lines, r.firstYear, sym[input["price-list"]], `expected ${expect}; lines sum ${lines}`);
}

// 2. Unseen inputs: per-seat × seats, credits at list rate × months, packs, ops seats, onboarding.
const run = (input) => calculateCost({ ...base, ...input });
const a = run({ "price-list": "eu", hub: "sales", tier: "enterprise", seats: "4", billing: "annual", "extra-credits": "2500", "capacity-packs": "3", "ops-seats": "2", "onboarding-quote": "3500" });
line("enterprise seats", get(a, "lineSeats") === 8400, get(a, "lineSeats"), "EUR", "175 × 4 × 12");
line("credits line", get(a, "lineCredits") === 300, get(a, "lineCredits"), "EUR", "2500 × 0.01 × 12");
line("capacity packs", get(a, "linePacks") === 360, get(a, "linePacks"), "EUR", "3 × 10 × 12");
line("ops seats", get(a, "lineOps") === 1200, get(a, "lineOps"), "EUR", "2 × 50 × 12");
line("onboarding", get(a, "lineOnboarding") === 3500, get(a, "lineOnboarding"), "EUR", "quote once");
line("enterprise first year", a.firstYear === 13760 && lineSum(a) === 13760, a.firstYear, "EUR", "sum of lines");
const b = run({ "price-list": "uk", tier: "professional", seats: "5", billing: "monthly" });
line("uk monthly seats", get(b, "lineSeats") === 450 && b.monthly === 450 && b.firstYear === 5400 && b.billed === 450, b.firstYear, "GBP", "90 × 5 a month; first year × 12");
line("uk starter ten seats", run({ "price-list": "uk", tier: "starter", seats: "10", billing: "annual" }).firstYear === 840, 840, "GBP", "7 × 10 × 12");
const d = run({ "price-list": "eu", tier: "professional", seats: "1", billing: "annual", "extra-credits": "100" });
line("eu annual monthly equiv", Math.abs(d.monthly - 91) < 0.01 && d.billed === 1092, d.monthly, "EUR", "(90 + 1) a month; 1,092 billed");
line("us sales enterprise annual only", run({ "price-list": "us", hub: "sales", tier: "enterprise", seats: "2", billing: "monthly" }).firstYear === 7100, 7100, "USD", "150 × 2 × 12 + 3,500 onboarding");
line("marketing starter per seat", run({ "price-list": "us", hub: "marketing", tier: "starter", seats: "3", billing: "annual" }).firstYear === 252, 252, "USD", "7 × 3 × 12");
line("us sales starter monthly", run({ "price-list": "us", hub: "sales", tier: "starter", seats: "5", billing: "monthly" }).firstYear === 1200, 1200, "USD", "20 × 5 × 12");
const x = run({ "price-list": "us", tier: "professional", seats: "2", billing: "monthly", "extra-credits": "9999", "capacity-packs": "9", "ops-seats": "9" });
line("us ignores eu extras", x.lines.length === 2 && x.firstYear === 3900, x.firstYear, "USD", "100 × 2 × 12 + 1,500; credits are the EU list's");
line("months reported", a.months === 12 && b.months === 1, a.months, "months", "annual 12, monthly 1");
console.log(bad ? "MEASURE_FAILED" : "MEASURE_OK");
process.exit(bad ? 1 : 0);
