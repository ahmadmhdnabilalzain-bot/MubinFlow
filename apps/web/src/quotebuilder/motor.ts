import { mulDiv, type Fils } from "@payroll/engine";
import { QuoteBuilderError } from "./errors";
import {
  ADD_ON_CODES, VEHICLE_CLASSES, MOTOR_USES,
  type AddOnCode, type MotorInsurerTable, type MotorRisk,
} from "./rating-types";
import { EMIRATES, ZERO, aed, bp, needMoney, pctText, sumFils, vatOf }
  from "./types";

/** Add-ons that only make sense on comprehensive cover. */
const COMPREHENSIVE_ONLY: readonly AddOnCode[] = [
  "agency_repair", "replacement_car", "off_road",
];

export interface MotorAddOnLine {
  code: AddOnCode;
  status: "included" | "optional" | "not_offered";
  /** What the client pays: the price if optional and chosen, else 0. */
  price: Fils;
  /** The listed price of an optional add-on (0 otherwise). */
  listPrice: Fils;
  selected: boolean;
}

export interface MotorRated {
  eligible: true;
  line: "motor";
  insurerId: string;
  insurerName: string;
  cover: MotorRisk["cover"];
  /** Premium before add-ons and VAT. */
  premium: Fils;
  addOns: readonly MotorAddOnLine[];
  addOnsTotal: Fils;
  /** Premium plus chosen add-ons, before VAT. */
  subtotal: Fils;
  /** 5% VAT on the subtotal, half up to the fil. */
  vat: Fils;
  total: Fils;
  excess: Fils;
  /** Plain English, one line per step, for the explain drawer. */
  why: readonly string[];
}

export interface Ineligible {
  eligible: false;
  insurerId: string;
  insurerName: string;
  reasons: readonly string[];
}

export type MotorRating = MotorRated | Ineligible;

export interface MotorContext {
  /** The year used for the vehicle's age (read from the demo clock). */
  asOfYear: number;
  addOns?: readonly AddOnCode[];
}

function checkRisk(r: MotorRisk, asOfYear: number): void {
  const bad = (m: string): never => {
    throw new QuoteBuilderError("BAD_RISK", m);
  };
  if (!VEHICLE_CLASSES.includes(r.vehicleClass)) bad("Unknown vehicle class");
  if (!MOTOR_USES.includes(r.use)) bad("Unknown use");
  if (!EMIRATES.includes(r.emirate)) bad("Unknown emirate");
  if (typeof r.valueFils !== "bigint" || r.valueFils <= 0n) {
    bad("Vehicle value must be more than zero");
  }
  if (!Number.isInteger(r.year) || r.year < 1950 || r.year > asOfYear + 1) {
    bad("Vehicle year is not usable");
  }
  if (!Number.isInteger(r.driverAge) || r.driverAge < 17 || r.driverAge > 99) {
    bad("Driver age is not usable");
  }
  if (!Number.isInteger(r.yearsNoClaim) || r.yearsNoClaim < 0) {
    bad("Years without a claim must be zero or more");
  }
}

function pickHighest<T>(xs: readonly T[], at: (x: T) => number,
  n: number): T | undefined {
  let best: T | undefined;
  for (const x of xs) {
    if (at(x) <= n && (best === undefined || at(x) > at(best))) best = x;
  }
  return best;
}

function addOnLines(t: MotorInsurerTable, risk: MotorRisk,
  chosen: readonly AddOnCode[]): MotorAddOnLine[] {
  for (const c of chosen) {
    if (!ADD_ON_CODES.includes(c)) {
      throw new QuoteBuilderError("ADD_ON_NOT_OFFERED", `Unknown add-on ${c}`);
    }
  }
  return ADD_ON_CODES.map((code): MotorAddOnLine => {
    const term = t.addOns[code];
    const off = risk.cover === "third_party" &&
      COMPREHENSIVE_ONLY.includes(code);
    const selected = chosen.includes(code);
    if (off || term.kind === "not_offered") {
      if (selected) {
        throw new QuoteBuilderError("ADD_ON_NOT_OFFERED",
          `${t.insurerName} does not offer ${code} on this cover`);
      }
      return { code, status: "not_offered", price: ZERO, listPrice: ZERO,
        selected: false };
    }
    if (term.kind === "included") {
      return { code, status: "included", price: ZERO, listPrice: ZERO,
        selected: true };
    }
    const price = needMoney(term.price, `${code} price`);
    return { code, status: "optional", price: selected ? price : ZERO,
      listPrice: price, selected };
  });
}

/**
 * One insurer's motor premium. Deterministic: every step is whole
 * fils, `HALF_UP` to the fil after each factor, then the minimum
 * premium floor (comprehensive only; a third-party price is flat and
 * is charged as listed). VAT is 5% of premium plus add-ons, half up.
 */
export function rateMotor(risk: MotorRisk, t: MotorInsurerTable,
  ctx: MotorContext): MotorRating {
  checkRisk(risk, ctx.asOfYear);
  needMoney(t.minimumPremium, "minimum premium");
  const lines = addOnLines(t, risk, ctx.addOns ?? []);
  const no = (...reasons: string[]): Ineligible => ({ eligible: false,
    insurerId: t.insurerId, insurerName: t.insurerName, reasons });
  const vehicleAge = ctx.asOfYear - risk.year;
  if (vehicleAge > t.maxVehicleAge) {
    return no(`Vehicle is ${vehicleAge} years old; this insurer rates up to ` +
      `${t.maxVehicleAge}.`);
  }
  const why: string[] = [];
  let premium: Fils;
  if (risk.cover === "third_party") {
    const flat = t.thirdPartyPrices[risk.vehicleClass];
    if (flat === undefined) return no(
      `Third party cover for a ${risk.vehicleClass} is not offered.`);
    premium = needMoney(flat, "third party price");
    why.push(`Third party is a flat price for a ${risk.vehicleClass}: ` +
      `${aed(premium)}.`);
  } else {
    const rated = comprehensive(risk, t, vehicleAge, why);
    if (!("premium" in rated)) return no(...rated.reasons);
    premium = rated.premium;
  }
  if (risk.cover === "comprehensive" && premium < t.minimumPremium) {
    why.push(`Below the minimum premium, so ${aed(t.minimumPremium)} ` +
      "applies.");
    premium = t.minimumPremium;
  }
  const addOnsTotal = sumFils(lines.map((l) => l.price));
  for (const l of lines) {
    if (l.selected && l.status === "optional") {
      why.push(`Add-on ${l.code}: ${aed(l.price)}.`);
    }
  }
  const subtotal = sumFils([premium, addOnsTotal]);
  const vat = vatOf(subtotal);
  why.push(`VAT at 5% on ${aed(subtotal)} is ${aed(vat)} ` +
    "(rounded half up to the fils).");
  const young = risk.driverAge < t.youngDriver.underAge;
  const excess = sumFils([t.excess[risk.cover],
    young ? t.youngDriver.extraExcess : ZERO]);
  if (young) {
    why.push(`Driver is under ${t.youngDriver.underAge}, so the excess ` +
      `includes ${aed(t.youngDriver.extraExcess)} extra.`);
  }
  return { eligible: true, line: "motor", insurerId: t.insurerId,
    insurerName: t.insurerName, cover: risk.cover, premium, addOns: lines,
    addOnsTotal, subtotal, vat, total: sumFils([subtotal, vat]), excess,
    why };
}

function comprehensive(risk: MotorRisk, t: MotorInsurerTable,
  vehicleAge: number, why: string[]):
  { premium: Fils } | { reasons: string[] } {
  const bands = t.bands[risk.vehicleClass] ?? [];
  const band = bands.find((b) => risk.valueFils >= b.minFils &&
    (b.maxFils === null || risk.valueFils < b.maxFils));
  if (band === undefined) {
    return { reasons: [`A ${risk.vehicleClass} worth ${aed(risk.valueFils)} ` +
      "is outside the values this insurer rates."] };
  }
  const age = t.driverAgeFactors.find((f) => risk.driverAge >= f.minAge &&
    risk.driverAge <= f.maxAge);
  if (age === undefined) {
    return { reasons: [`Driver age ${risk.driverAge} is not rated.`] };
  }
  let p = mulDiv(risk.valueFils, BigInt(band.rateBp), 10_000n, "HALF_UP");
  why.push(`Base: ${pctText(band.rateBp)} of the vehicle value ` +
    `${aed(risk.valueFils)} is ${aed(p)}.`);
  const step = (label: string, factorBp: number): void => {
    const before = p;
    p = bp(p, factorBp);
    why.push(`${label}: ${pctText(factorBp)} of ${aed(before)} is ` +
      `${aed(p)}.`);
  };
  step(`Driver aged ${risk.driverAge}`, age.factorBp);
  const nc = pickHighest(t.noClaimFactors, (f) => f.minYears,
    risk.yearsNoClaim);
  step(`${risk.yearsNoClaim} years without a claim`, nc?.factorBp ?? 10_000);
  const va = pickHighest(t.vehicleAgeFactors, (f) => f.minAge, vehicleAge);
  step(`Vehicle ${vehicleAge} years old`, va?.factorBp ?? 10_000);
  step(`Use: ${risk.use}`, t.useFactorsBp[risk.use]);
  step(`Registered in ${risk.emirate.replace(/_/g, " ")}`,
    t.emirateFactorsBp[risk.emirate] ?? 10_000);
  return { premium: p };
}
