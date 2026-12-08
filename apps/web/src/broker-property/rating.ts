import { fils, mulDiv, type Fils } from "@payroll/engine";
import { PROPERTY_INSURERS, type PropertyInsurer } from "./panel";
import type {
  Activity, CivilDefence, Construction, CoverCode, CoverLine, Location,
  PropertyEmirate, PropertyOption, PropertyRisk, TermLine,
} from "./types";

/**
 * Rating a company's property risk (broker edition, PL2). Pure: no
 * clock and no store. A rate is a whole number of ten-thousandths of a
 * per mille ("rate points"): 8500 is 0.85 per mille, so AED 1,000,000
 * at 8500 costs AED 850.00. Every step rounds half up to a whole rate
 * point or a whole fil, so the same risk always gives the same figure.
 *
 * The base rates sit inside the UAE ranges found for the PL2 report
 * (about 1 to 5 per mille of the sum insured for company property, with
 * warehouses and shops near 1.5 to 2 per mille). The factors move the
 * base the way an underwriter reads a risk: how it is built, what
 * protects it, where it stands and what it has lost.
 */
export const BASE_RATE: Readonly<Record<Activity, number>> = {
  office: 8500, retail: 13500, warehouse: 15500, "light-factory": 21000,
  "heavy-factory": 31000,
};

export const CONSTRUCTION_BP: Readonly<Record<Construction, number>> = {
  concrete: 9000, mixed: 10000, "steel-panel": 12000,
};
export const EMIRATE_BP: Readonly<Record<PropertyEmirate, number>> = {
  Dubai: 10000, "Abu Dhabi": 9500, Sharjah: 10500,
};
export const SPRINKLER_BP = 8500;
export const ALARM_BP = 9500;
export const CIVIL_DEFENCE_BP: Readonly<Record<CivilDefence, number>> = {
  valid: 10000, expired: 11000, none: 12500,
};
/** Claims in the last three years: 0, 1, 2, 3 or more. */
export const CLAIMS_BP: readonly number[] = [9500, 10500, 12500, 15000];

/** Rates of the covers that are not a sum at a location. */
export const COVER_RATE = { mb: 3200, money: 3000, fidelity: 4000,
  liability: 1200, transit: 900 } as const;
/** Liability scales with what the business does (basis points). */
export const LIABILITY_BP: Readonly<Record<Activity, number>> = {
  office: 8000, retail: 10000, warehouse: 11000, "light-factory": 14000,
  "heavy-factory": 18000,
};
/** Fire and allied perils is a narrower base than all risks. */
export const FIRE_ONLY_BP = 7000;
/** Business interruption follows the property rate, a little lower. */
export const BI_BP = 9000;
/** The smallest premium an insurer writes a risk for: AED 1,500. */
export const MINIMUM_PREMIUM: Fils = fils(150_000n);

const bp = (n: number, f: number): number => Math.round(n * f / 10000);

/** The property rate points of one location for one insurer. */
export function locationRate(l: Location, activity: Activity,
  claims3y: number, insurer: PropertyInsurer): number {
  let r = BASE_RATE[activity];
  r = bp(r, CONSTRUCTION_BP[l.construction]);
  r = bp(r, EMIRATE_BP[l.emirate]);
  if (l.protection.sprinklers) r = bp(r, SPRINKLER_BP);
  if (l.protection.alarms) r = bp(r, ALARM_BP);
  r = bp(r, CIVIL_DEFENCE_BP[l.protection.civilDefence]);
  r = bp(r, CLAIMS_BP[Math.min(claims3y, 3)]!);
  return bp(r, insurer.factorBp);
}

/** Premium of a basis at a rate (whole fils, half up). */
export const premiumOf = (basis: Fils, rate: number): Fils =>
  mulDiv(basis, BigInt(rate), 10_000_000n, "HALF_UP");

/** What a location's all-risks or fire cover is rated on. */
export const propertyBasis = (l: Location, factory: boolean): Fils =>
  fils(l.sums.building + l.sums.contents + l.sums.fitOut +
    l.sums.stock + (factory ? l.sums.machinery : 0n));

/** The total sum insured across every location and every sum. */
export const totalInsured = (r: PropertyRisk): Fils =>
  fils(r.locations.reduce((t, l) => t + l.sums.building +
    l.sums.contents + l.sums.fitOut + l.sums.stock + l.sums.machinery,
  0n));

const aedText = (n: number): string => `AED ${n.toLocaleString("en-US")}`;
const aedOf = (f: Fils): string => aedText(Number(f / 100n));

const exclusionsFor = (i: PropertyInsurer): string[] => [
  "War, invasion and nuclear risks",
  "Wear and tear, gradual deterioration and corrosion",
  "Loss of stock found only at a stock-take",
  "Theft without forced and violent entry",
  ...(i.flood === "extension" ? ["Flood and water damage unless the " +
    "flood extension is added"] : []),
  "Consequential loss, except as shown under business interruption",
];

function termsFor(r: PropertyRisk, i: PropertyInsurer, par: boolean)
  : { deductibles: TermLine[]; subLimits: TermLine[] } {
  const ded = i.deductibleAed[r.activity];
  const deductibles: TermLine[] = [{ label: "Fire and other perils",
    text: `${aedText(ded)} each and every loss` }];
  if (par && i.flood === "covered") deductibles.push({
    label: "Flood and water damage",
    text: `${aedText(Math.max(ded, 2500))} each and every loss` });
  if (r.covers.includes("mb")) deductibles.push({
    label: "Machinery breakdown",
    text: i.mbDeductibleAed === 0 ? "Not written by this insurer"
      : `${aedText(i.mbDeductibleAed)} each and every loss` });
  if (r.covers.includes("bi")) deductibles.push({
    label: "Business interruption", text: "3 days waiting period" });
  const subLimits: TermLine[] = [
    { label: "Debris removal", text: "10% of the loss" },
    { label: "Professional fees", text: "5% of the loss" },
    { label: "Fit-out and improvements", text: "Up to the sum insured " +
      "shown at each location" }];
  if (r.covers.includes("money")) subLimits.push({ label: "Money in " +
    "transit", text: "AED 50,000 any one carrying" });
  if (r.covers.includes("transit")) subLimits.push({ label:
    "Goods in transit", text: "AED 500,000 any one vehicle" });
  return { deductibles, subLimits };
}

/** One insurer's answer for the whole risk. Never throws: an insurer
 * that cannot write it says why. */
export function ratePropertyRisk(r: PropertyRisk, i: PropertyInsurer)
  : PropertyOption {
  const reasons: string[] = [];
  if (!i.writes.includes(r.activity)) reasons.push(`${i.name} does ` +
    "not write this kind of business.");
  if (r.covers.includes("mb") && i.mbDeductibleAed === 0) {
    reasons.push(`${i.name} does not write machinery breakdown.`);
  }
  if (r.locations.length === 0) reasons.push("Add at least one location.");
  if (reasons.length > 0) return { eligible: false, insurerId: i.id,
    insurerName: i.name, reasons };
  const factory = r.line === "factory";
  const base: CoverCode = r.covers.includes("fire") &&
    !r.covers.includes("par") ? "fire" : "par";
  const lines: CoverLine[] = [];
  const why: string[] = [];
  let basisAll = 0n;
  let weighted = 0n;
  for (const l of r.locations) {
    const rate = locationRate(l, r.activity, r.claims3y, i);
    const b = propertyBasis(l, factory);
    const cut = base === "fire" ? bp(rate, FIRE_ONLY_BP) : rate;
    basisAll += b;
    weighted += b * BigInt(cut);
    why.push(`${l.label}: ${(cut / 10000).toFixed(2)} per mille of ` +
      `${aedOf(b)}.`);
  }
  const avg = basisAll === 0n ? 0 : Number(weighted / basisAll);
  const covers = r.covers.filter((c) => c !== "par" && c !== "fire");
  if (r.covers.includes("par") || r.covers.includes("fire")) {
    lines.push({ code: base, basisFils: fils(basisAll), rate: avg,
      premiumFils: fils(r.locations.reduce((t, l) => t + premiumOf(
        propertyBasis(l, factory), base === "fire"
          ? bp(locationRate(l, r.activity, r.claims3y, i), FIRE_ONLY_BP)
          : locationRate(l, r.activity, r.claims3y, i)), 0n)) });
  }
  const machinery = fils(r.locations.reduce((t, l) =>
    t + l.sums.machinery, 0n));
  for (const c of covers) {
    const line = extra(c, r, i, avg, machinery);
    if (line !== null) lines.push(line);
  }
  const sum = fils(lines.reduce((t, x) => t + x.premiumFils, 0n));
  const net = sum < MINIMUM_PREMIUM ? MINIMUM_PREMIUM : sum;
  if (net !== sum) why.push("The insurer's minimum premium applies.");
  const t = termsFor(r, i, true);
  return { eligible: true, insurerId: i.id, insurerName: i.name, lines,
    netFils: net, deductibles: t.deductibles, subLimits: t.subLimits,
    exclusions: exclusionsFor(i), why };
}

function extra(c: CoverCode, r: PropertyRisk, i: PropertyInsurer,
  avg: number, machinery: Fils): CoverLine | null {
  const f = i.factorBp;
  const line = (basis: Fils, rate: number): CoverLine | null =>
    basis === 0n ? null : { code: c, basisFils: basis, rate,
      premiumFils: premiumOf(basis, rate) };
  switch (c) {
    case "mb": return line(machinery, bp(COVER_RATE.mb, f));
    case "bi": return line(r.limits.grossProfit, bp(avg, BI_BP));
    case "money": return line(r.limits.money, bp(COVER_RATE.money, f));
    case "fidelity": return line(r.limits.fidelity,
      bp(COVER_RATE.fidelity, f));
    case "liability": return line(r.limits.liability, bp(bp(
      COVER_RATE.liability, LIABILITY_BP[r.activity]), f));
    case "transit": return line(r.limits.transit,
      bp(COVER_RATE.transit, f));
    default: return null;
  }
}

/** Every insurer of the panel, rated. */
export const ratePanel = (r: PropertyRisk): PropertyOption[] =>
  PROPERTY_INSURERS.map((i) => ratePropertyRisk(r, i));

/** Net premium over the total sum insured, in rate points. */
export function overallRate(netFils: Fils, insured: Fils): number {
  if (insured === 0n) return 0;
  return Number(mulDiv(netFils, 10_000_000n, insured, "HALF_UP"));
}
