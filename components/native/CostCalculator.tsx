"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { calculateCost, EMPTY_INPUT, type CalculatorInput, type CostResult } from "@/lib/hubspot-pricing";
import { formatMessage, formatPrice, type UiStrings } from "@/lib/ui-strings";

export type { CostResult };
export type Sample = { id: string; label: string; input: CalculatorInput };

type Props = {
  t: UiStrings;
  language: string;
  samples: Sample[];
  renderLine: (t: UiStrings, result: CostResult) => { key: string; text: string; amount: number }[];
};

const numberFields = ["seats", "extra-credits", "ops-seats", "capacity-packs", "marketing-contacts", "onboarding-quote"] as const;
const selectFields = ["price-list", "hub", "tier", "billing"] as const;

function readForm(form: HTMLFormElement): CalculatorInput {
  const value = (id: string) => String(new FormData(form).get(id) ?? "");
  return {
    "price-list": value("price-list") as CalculatorInput["price-list"],
    hub: value("hub") as CalculatorInput["hub"],
    tier: value("tier") as CalculatorInput["tier"],
    billing: value("billing") as CalculatorInput["billing"],
    seats: Number(value("seats")),
    "extra-credits": Number(value("extra-credits")),
    "ops-seats": Number(value("ops-seats")),
    "capacity-packs": Number(value("capacity-packs")),
    "marketing-contacts": Number(value("marketing-contacts")),
    "onboarding-quote": Number(value("onboarding-quote")),
  };
}

export default function CostCalculator({ t, language, samples, renderLine }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<CostResult | null>(null);
  const [state, setState] = useState<"idle" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<string | null>(null);
  const [copyLabel, setCopyLabel] = useState<string | null>(null);
  const [activeSample, setActiveSample] = useState<string | null>(null);
  const undoRef = useRef<CalculatorInput | null>(null);
  const id = useId();

  useEffect(() => { if (copyLabel) { const h = setTimeout(() => setCopyLabel(null), 2000); return () => clearTimeout(h); } }, [copyLabel]);

  function applyInput(input: CalculatorInput) {
    const form = formRef.current;
    if (!form) return;
    for (const key of selectFields) {
      const el = form.elements.namedItem(key) as HTMLSelectElement | null;
      if (el) el.value = input[key];
    }
    for (const key of numberFields) {
      const el = form.elements.namedItem(key) as HTMLInputElement | null;
      if (el) el.value = String(input[key]);
    }
  }

  function run(input: CalculatorInput) {
    const seats = Number(input.seats);
    if (!Number.isFinite(seats) || seats < 1) {
      setState("error"); setError("errSeats"); setErrorField("seats"); setResult(null);
      return false;
    }
    for (const key of numberFields) {
      const n = Number(input[key]);
      if (!Number.isFinite(n) || n < 0) {
        setState("error"); setError("errNumber"); setErrorField(key); setResult(null);
        return false;
      }
    }
    setState("success"); setError(null); setErrorField(null);
    setResult(calculateCost(input));
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    return true;
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setActiveSample(null);
    run(readForm(e.currentTarget));
  }

  function trySample(sample: Sample) {
    if (!formRef.current) return;
    undoRef.current = readForm(formRef.current);
    applyInput(sample.input);
    setActiveSample(sample.id);
    run(sample.input);
  }

  function undoSample() {
    if (undoRef.current) { applyInput(undoRef.current); run(undoRef.current); }
    undoRef.current = null;
    setActiveSample(null);
  }

  async function copyBreakdown() {
    if (!result) return;
    const text = renderLine(t, result).map((l) => `${l.text}\t${formatPrice(l.amount, result.currency, language)}`).join("\n")
      + `\n${t.monthlyEquivalent}\t${formatPrice(result.monthly, result.currency, language)}`
      + `\n${result.months === 12 ? t.billedAnnual : t.billedMonthly}\t${formatPrice(result.billed, result.currency, language)}`
      + `\n${t.firstYear}\t${formatPrice(result.firstYear, result.currency, language)}`;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else throw new Error("no clipboard api");
      setCopyLabel("copied");
    } catch {
      // Safari and non-secure contexts: the selection fallback
      try {
        const ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand("copy"); document.body.removeChild(ta);
        setCopyLabel(ok ? "copied" : "copyFailed");
      } catch { setCopyLabel("copyFailed"); }
    }
  }

  const money = (n: number, c: CostResult["currency"]) => formatPrice(n, c, language);
  const describedBy = (key: string) => (errorField === key ? `${id}-${key}-error` : undefined);
  const err = (key: string) => errorField === key ? <p className="hpc-field-error" id={`${id}-${key}-error`} role="alert">{error ? t[error as "errSeats"] : ""}</p> : null;

  return (
    <>
    <div className="hpc-calculator" id="cost-calculator" data-shipsite-tool="hubspot-cost-calculator" data-capability="hubspot-cost-calculator" data-operation="formula" data-state={state === "idle" ? "idle" : state}>
      <form ref={formRef} onSubmit={onSubmit} noValidate className="hpc-form">
        <div className="hpc-fields">
          <label className="hpc-field"><span>{t.fPriceList}</span>
            <select id="price-list" name="price-list" data-tool-input="price-list" defaultValue={EMPTY_INPUT["price-list"]}>
              <option value="us">{t.optUs}</option><option value="uk">{t.optUk}</option><option value="eu">{t.optEu}</option>
            </select>
          </label>
          <label className="hpc-field"><span>{t.fHub}</span>
            <select id="hub" name="hub" data-tool-input="hub" defaultValue={EMPTY_INPUT.hub}>
              <option value="sales">{t.optSales}</option><option value="marketing">{t.optMarketing}</option>
            </select>
          </label>
          <label className="hpc-field"><span>{t.fTier}</span>
            <select id="tier" name="tier" data-tool-input="tier" defaultValue={EMPTY_INPUT.tier}>
              <option value="starter">{t.optStarter}</option><option value="professional">{t.optProfessional}</option><option value="enterprise">{t.optEnterprise}</option>
            </select>
          </label>
          <label className="hpc-field"><span>{t.fSeats}</span>
            <input id="seats" name="seats" data-tool-input="seats" type="number" inputMode="numeric" min={1} step={1} placeholder="5" defaultValue={EMPTY_INPUT.seats} aria-invalid={errorField === "seats" || undefined} aria-describedby={describedBy("seats")} />
            {err("seats")}
          </label>
        </div>
        <details className="hpc-more">
          <summary>{t.fMore}</summary>
          <div className="hpc-fields">
            <label className="hpc-field"><span>{t.fBilling}</span>
              <select id="billing" name="billing" data-tool-input="billing" defaultValue={EMPTY_INPUT.billing}>
                <option value="monthly">{t.optMonthly}</option><option value="annual">{t.optAnnual}</option>
              </select>
            </label>
            <label className="hpc-field"><span>{t.fCredits}</span>
              <input id="extra-credits" name="extra-credits" data-tool-input="extra-credits" type="number" inputMode="numeric" min={0} step={1} placeholder="0" defaultValue={EMPTY_INPUT["extra-credits"]} aria-describedby={describedBy("extra-credits")} />
              {err("extra-credits")}
            </label>
            <label className="hpc-field"><span>{t.fOps}</span>
              <input id="ops-seats" name="ops-seats" data-tool-input="ops-seats" type="number" inputMode="numeric" min={0} step={1} placeholder="0" defaultValue={EMPTY_INPUT["ops-seats"]} aria-describedby={describedBy("ops-seats")} />
              {err("ops-seats")}
            </label>
            <label className="hpc-field"><span>{t.fPacks}</span>
              <input id="capacity-packs" name="capacity-packs" data-tool-input="capacity-packs" type="number" inputMode="numeric" min={0} step={1} placeholder="0" defaultValue={EMPTY_INPUT["capacity-packs"]} aria-describedby={describedBy("capacity-packs")} />
              {err("capacity-packs")}
            </label>
            <label className="hpc-field"><span>{t.fContacts}</span>
              <input id="marketing-contacts" name="marketing-contacts" data-tool-input="marketing-contacts" type="number" inputMode="numeric" min={0} step={1} placeholder="1000" defaultValue={EMPTY_INPUT["marketing-contacts"]} aria-describedby={describedBy("marketing-contacts")} />
              {err("marketing-contacts")}
            </label>
            <label className="hpc-field"><span>{t.fQuote}</span>
              <input id="onboarding-quote" name="onboarding-quote" data-tool-input="onboarding-quote" type="number" inputMode="decimal" min={0} step={1} placeholder="0" defaultValue={EMPTY_INPUT["onboarding-quote"]} aria-describedby={describedBy("onboarding-quote")} />
              {err("onboarding-quote")}
            </label>
          </div>
        </details>
        <div className="hpc-actions">
          <button type="submit" className="hpc-primary" data-jtbd-action="calculate">{t.calculate}</button>
        </div>
      </form>

      <div
        className="hpc-result"
        ref={resultRef}
        data-state={state}
        data-tool-output="hubspot-cost-calculator"
        data-error={state === "error" ? error ?? undefined : undefined}
        data-task-reason={state === "error" ? "invalid_input" : undefined}
        aria-live="polite"
      >
        {result ? (
          <div className="hpc-result-inner" role="group" aria-label={t.resultLabel}>
            <dl className="hpc-lines">
              {renderLine(t, result).map((line) => (
                <div className="hpc-line" key={line.key}><dt>{line.text}</dt><dd>{money(line.amount, result.currency)}</dd></div>
              ))}
            </dl>
            <p className="hpc-total result-line">
              <span className="hpc-total-label">{t.firstYear}</span>{" "}
              <strong className="total-mark">{money(result.firstYear, result.currency)}</strong>
            </p>
            <dl className="hpc-totals">
              <div><dt>{result.months === 12 ? t.billedAnnual : t.billedMonthly}</dt><dd>{money(result.billed, result.currency)}</dd></div>
              <div><dt>{t.monthlyEquivalent}</dt><dd>{money(result.monthly, result.currency)}</dd></div>
            </dl>
            {result.notes.length ? (
              <ul className="hpc-notes">{result.notes.map((n, i) => <li key={i}>{formatMessage(t[n.key as keyof UiStrings] ?? "", n.values)}</li>)}</ul>
            ) : null}
            <button type="button" className="hpc-secondary" onClick={copyBreakdown}>{copyLabel ? t[copyLabel as "copied"] : t.copy}</button>
          </div>
        ) : (
          <p className="hpc-empty">{state === "error" ? (error ? t[error as "errSeats"] : "") : t.emptyResult}</p>
        )}
      </div>
    </div>

    <div className="hpc-samples" data-shipsite-sample>
        {samples.map((sample) => (
          <div className="hpc-sample" key={sample.id}>
            <p className="hpc-sample-label">{t.sampleLabel}: {sample.label}</p>
            {activeSample === sample.id
              ? <button type="button" className="hpc-link" onClick={undoSample}>{t.sampleUndo}</button>
              : <button type="button" className="hpc-link" onClick={() => trySample(sample)}>{t.sampleTry}</button>}
          </div>
        ))}
      </div>
    </>
  );
}

export function breakdownLines(t: UiStrings, result: CostResult): { key: string; text: string; amount: number }[] {
  return result.lines.map((line) => ({ key: line.key, amount: line.amount, text: lineText(t, line) }));
}

function lineText(t: UiStrings, line: CostResult["lines"][number]): string {
  const n = Math.round;
  switch (line.key) {
    case "lineSeats": {
      const perSeat = line.amount !== 0 && line.meta?.perSeat;
      void perSeat;
      return line.meta?.perSeat
        ? formatMessage(t.lineSeats, line.meta)
        : formatMessage(t.lineTier, line.meta ?? { months: 1 });
    }
    case "lineOnboarding": return t.lineOnboarding;
    case "lineCredits": return formatMessage(t.lineCredits, line.meta ?? {});
    case "linePacks": return formatMessage(t.linePacks, line.meta ?? {});
    case "lineOps": return formatMessage(t.lineOps, line.meta ?? {});
    default: return line.key;
  }
  void n;
}
