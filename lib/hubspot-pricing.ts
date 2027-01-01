// The calculator's published list prices and arithmetic. One engine serves the
// page's sample (server) and the tool (browser), so the sample is the real result.

export type Region = "us" | "uk" | "eu";
export type Hub = "sales" | "marketing";
export type Tier = "starter" | "professional" | "enterprise";
export type Billing = "monthly" | "annual";

export type CalculatorInput = {
  "price-list": Region;
  hub: Hub;
  tier: Tier;
  seats: number;
  billing: Billing;
  "extra-credits": number;
  "ops-seats": number;
  "capacity-packs": number;
  "marketing-contacts": number;
  "onboarding-quote": number;
};

export type LineMeta = Record<string, string | number>;
export type CostLine = { key: "lineSeats" | "lineOnboarding" | "lineCredits" | "linePacks" | "lineOps"; amount: number; meta: LineMeta };
export type CostNote = { key: string; values: LineMeta };
export type CostResult = {
  currency: "USD" | "GBP" | "EUR";
  months: number;
  lines: CostLine[];
  billed: number;
  monthly: number;
  firstYear: number;
  notes: CostNote[];
};

export const EMPTY_INPUT: CalculatorInput = {
  "price-list": "us", hub: "sales", tier: "professional", seats: 5, billing: "annual",
  "extra-credits": 0, "ops-seats": 0, "capacity-packs": 0, "marketing-contacts": 1000,
  "onboarding-quote": 0,
};

// A seat a month, in the list's own currency. null: sold on an annual commitment only.
type SeatPrice = { monthly: number | null; annual: number };
const SEAT_PRICES: Record<Region, Record<Tier, SeatPrice>> = {
  us: { starter: { monthly: 20, annual: 7 }, professional: { monthly: 100, annual: 90 }, enterprise: { monthly: null, annual: 150 } },
  uk: { starter: { monthly: 9, annual: 7 }, professional: { monthly: 90, annual: 81 }, enterprise: { monthly: null, annual: 155 } },
  eu: { starter: { monthly: 10, annual: 7 }, professional: { monthly: 100, annual: 90 }, enterprise: { monthly: null, annual: 175 } },
};
// US Marketing Hub: Starter per seat, Professional and Enterprise by tier.
const MARKETING_TIER_PRICE: Record<Tier, SeatPrice> = {
  starter: { monthly: 20, annual: 7 },
  professional: { monthly: 890, annual: 800 },
  enterprise: { monthly: null, annual: 3600 },
};
const MARKETING_INCLUDED: Record<Tier, { seats: number; contacts: number }> = {
  starter: { seats: 1, contacts: 1000 },
  professional: { seats: 3, contacts: 2000 },
  enterprise: { seats: 5, contacts: 10000 },
};
const US_ONBOARDING: Record<Hub, Record<Tier, number>> = {
  sales: { starter: 0, professional: 1500, enterprise: 3500 },
  marketing: { starter: 0, professional: 3000, enterprise: 7000 },
};
const OPS_SEAT_PRICE = 50;
const CAPACITY_PACK_PRICE = 10;
const CREDIT_RATE = 0.01;
const CURRENCIES: Record<Region, "USD" | "GBP" | "EUR"> = { us: "USD", uk: "GBP", eu: "EUR" };

const count = (n: number) => Math.max(0, Math.floor(Number.isFinite(n) ? n : 0));
const money = (n: number) => Math.round(n * 100) / 100;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function productName(region: Region, hub: Hub, tier: Tier): string {
  if (region === "us") return `${hub === "sales" ? "Sales Hub" : "Marketing Hub"} ${cap(tier)}`;
  return tier === "starter" ? "Starter" : `${cap(tier)} GTM Seat`;
}

export function calculateCost(input: CalculatorInput): CostResult {
  // Accept numbers or numeric strings (form values, acceptance samples).
  const str = (v: unknown) => String(v ?? "").trim();
  const num = (v: unknown) => { const n = Number(str(v)); return Number.isFinite(n) ? n : 0; };
  const region = (str(input["price-list"]) || "us") as Region;
  const hub = (str(input.hub) || "sales") as Hub;
  const tier = (str(input.tier) || "starter") as Tier;
  const seats = Math.max(1, Math.round(num(input.seats)));
  const billing = (str(input.billing) || "monthly") as Billing;
  const months = billing === "annual" ? 12 : 1;
  const lines: CostLine[] = [];
  const notes: CostNote[] = [];
  const byTier = region === "us" && hub === "marketing" && tier !== "starter";

  // Subscription.
  const table = region === "us" && hub === "marketing" ? MARKETING_TIER_PRICE : SEAT_PRICES[region];
  const price = table[tier];
  let unit = billing === "annual" ? price.annual : price.monthly;
  if (unit == null) {
    unit = price.annual ?? 0;
    notes.push({ key: "noteAnnualOnly", values: { tier: productName(region, hub, tier) } });
  }
  lines.push({
    key: "lineSeats",
    amount: money(unit * (byTier ? 1 : seats) * months),
    meta: byTier
      ? { product: productName(region, hub, tier), months }
      : { perSeat: "1", product: productName(region, hub, tier), seats, unit, months },
  });

  // Onboarding: a published fee in the US, a quote elsewhere. Starter needs none.
  const quote = num(input["onboarding-quote"]);
  if (region === "us") {
    const fee = US_ONBOARDING[hub][tier];
    if (fee > 0) lines.push({ key: "lineOnboarding", amount: fee, meta: {} });
  } else if (tier !== "starter") {
    if (quote > 0) lines.push({ key: "lineOnboarding", amount: quote, meta: {} });
    else notes.push({ key: "noteOnboardingQuote", values: { tier: productName(region, hub, tier) } });
  }

  // Credits, capacity packs and Ops Seats belong to the seats-and-credits (EU) list.
  if (region === "eu") {
    const credits = num(input["extra-credits"]);
    if (credits > 0) lines.push({ key: "lineCredits", amount: money(credits * CREDIT_RATE * months), meta: { n: credits, rate: 0.01, months } });
    const packs = num(input["capacity-packs"]);
    if (packs > 0) lines.push({ key: "linePacks", amount: packs * CAPACITY_PACK_PRICE * months, meta: { n: packs, price: CAPACITY_PACK_PRICE, months } });
    const ops = num(input["ops-seats"]);
    if (ops > 0) {
      if (tier === "starter") notes.push({ key: "noteOpsStarter", values: {} });
      else lines.push({ key: "lineOps", amount: ops * OPS_SEAT_PRICE * months, meta: { n: ops, price: OPS_SEAT_PRICE, months } });
    }
  }

  // The calculator stops at each tier's allowances.
  if (region === "us" && hub === "marketing") {
    const included = MARKETING_INCLUDED[tier];
    if (byTier || num(input["marketing-contacts"]) > included.contacts)
      notes.push({ key: "noteContacts", values: { included: included.contacts.toLocaleString("en-US") } });
    if (byTier && seats > included.seats)
      notes.push({ key: "noteCoreSeats", values: { included: included.seats, tier: productName(region, hub, tier) } });
  }
  if (tier === "starter" && seats > 10) notes.push({ key: "noteSeatCap", values: { seats } });

  const recurring = lines.filter((l) => l.key !== "lineOnboarding").reduce((s, l) => s + l.amount, 0);
  const once = lines.filter((l) => l.key === "lineOnboarding").reduce((s, l) => s + l.amount, 0);
  const monthly = money(recurring / months);
  return {
    currency: CURRENCIES[region], months, lines, notes,
    billed: money(recurring + once),
    monthly,
    firstYear: money(monthly * 12 + once),
  };
}

// The tool's worked examples: the page's two worked totals and the acceptance samples.
export const SAMPLES: { id: string; label: string; input: CalculatorInput }[] = [
  { id: "eu-pro", label: "EU Professional, 8 seats, 4,000 credits, €3,000 onboarding", input: { ...EMPTY_INPUT, "price-list": "eu", hub: "sales", tier: "professional", seats: 8, billing: "annual", "extra-credits": 4000, "onboarding-quote": 3000 } },
  { id: "us-sales-pro", label: "US Sales Hub Professional, 6 seats, annual", input: { ...EMPTY_INPUT, "price-list": "us", hub: "sales", tier: "professional", seats: 6, billing: "annual" } },
  { id: "uk-starter", label: "UK Starter, 3 seats, monthly", input: { ...EMPTY_INPUT, "price-list": "uk", tier: "starter", seats: 3, billing: "monthly" } },
  { id: "us-marketing-pro", label: "US Marketing Hub Professional, 4 seats, annual, 2,000 contacts", input: { ...EMPTY_INPUT, "price-list": "us", hub: "marketing", tier: "professional", seats: 4, billing: "annual", "marketing-contacts": 2000 } },
];
