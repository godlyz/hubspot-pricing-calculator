// The words the site's own code writes, in every language the site serves.
// Page copy lives in content/*.json; a component renders `t.someKey`.

/** Every string the site's code uses, in the primary language. */
const primary = {
  menuLabel: "Menu",
  contactName: "Your name",
  contactEmail: "Email for the reply",
  contactMessage: "Message",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactSent: "Your message was stored. We reply to the email address you gave.",
  contactFailed: "The message could not be sent. Check the fields and try again.",
  copyDone: "Copied",
  copy: "Copy",
  closeMenu: "Close menu",
  toolTitle: "HubSpot cost calculator",
  fPriceList: "Price list",
  fHub: "Hub",
  fTier: "Edition",
  fSeats: "Paid seats",
  fBilling: "Billing",
  fCredits: "Credits over the allowance each month",
  fOps: "Ops Seats (EU only)",
  fPacks: "Capacity packs (1,000 credits each)",
  fContacts: "Marketing contacts (US only)",
  fQuote: "Onboarding you were quoted (UK and EU)",
  optUs: "US, per hub",
  optUk: "UK, per seat",
  optEu: "EU, per seat",
  optSales: "Sales Hub",
  optMarketing: "Marketing Hub",
  optStarter: "Starter",
  optProfessional: "Professional",
  optEnterprise: "Enterprise",
  optMonthly: "Monthly",
  optAnnual: "Annual",
  fMore: "More options: credits, Ops Seats, contacts, onboarding",
  calculate: "Calculate my cost",
  copied: "Copied",
  copyFailed: "Copy failed. Select the lines and copy them by hand.",
  resultLabel: "Cost breakdown",
  monthlyEquivalent: "Monthly equivalent",
  billedMonthly: "Billed each month",
  billedAnnual: "Billed once a year",
  firstYear: "First-year total",
  emptyResult: "Your itemized total appears here.",
  errSeats: "Enter a number of seats, 1 or more.",
  errNumber: "Enter a whole number, 0 or more.",
  lineSeats: "{product}, {seats} paid seats × {unit} a seat a month, {months} months",
  lineTier: "{product}, {months} months",
  lineOnboarding: "Onboarding, one-time",
  lineCredits: "{n} credits over the allowance × {rate} a credit, {months} months",
  linePacks: "{n} capacity packs × {price} a pack, {months} months",
  lineOps: "{n} Ops Seats × {price} a seat a month, {months} months",
  noteSeatCap: "Starter stops at 10 paid seats; a larger team moves up to Professional.",
  noteAnnualOnly: "{tier} is sold on an annual commitment only, so the total uses its annual price.",
  noteOnboardingQuote: "Onboarding is required for {tier}; its price is quoted to you, so add the figure you were given.",
  noteOpsStarter: "Ops Seats belong to Professional and Enterprise, so they are not added on Starter.",
  noteContacts: "This calculator stops at the {included} marketing contacts included; contact tiers above the allowance are not added.",
  noteCoreSeats: "The {tier} price includes {included} core seats; extra core seats are not added.",
  sampleLabel: "Sample",
  sampleTry: "Try this sample",
  sampleUndo: "Undo sample",
  sampleTitle: "Sample input and its result",
  footnote: "Every sum runs in your browser on published list prices; nothing you type is uploaded or stored.",
  navHome: "Calculator",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

const translations: Record<string, Partial<UiStrings>> = {
};

export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(/^[a-z]{2}(?![a-z])/i.test(language || "") ? language : "en-US", { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
}
