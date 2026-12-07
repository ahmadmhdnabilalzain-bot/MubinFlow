import type { Fils } from "@payroll/engine";
import { QuoteBuilderError } from "./errors";
import type { Ineligible } from "./motor";
import {
  AGE_BANDS, type AgeBand, type MedicalPlan, type MedicalRisk, type Relation,
} from "./rating-types";
import { EMIRATES, ZERO, aed, bp, needMoney, pctText, sumFils, vatOf }
  from "./types";

export interface MedicalMemberLine {
  index: number;
  relation: Relation;
  ageBand: AgeBand;
  premium: Fils;
}

export interface MedicalRated {
  eligible: true;
  line: "medical";
  insurerId: string;
  insurerName: string;
  planId: string;
  planName: string;
  members: readonly MedicalMemberLine[];
  /** Sum of the member premiums, before any group discount. */
  grossPremium: Fils;
  groupDiscount: Fils;
  /** Premium after the group discount, before VAT. */
  premium: Fils;
  subtotal: Fils;
  /** 5% VAT on the subtotal, half up to the fil. */
  vat: Fils;
  total: Fils;
  /** The plan's deductible (the amount the client pays first). */
  excess: Fils;
  /** Benefit lines for a side-by-side comparison. */
  terms: readonly string[];
  why: readonly string[];
}

export type MedicalRating = MedicalRated | Ineligible;

function checkRisk(r: MedicalRisk): void {
  const bad = (m: string): never => {
    throw new QuoteBuilderError("BAD_RISK", m);
  };
  if (!EMIRATES.includes(r.emirate)) bad("Unknown emirate");
  if (r.kind !== "individual" && r.kind !== "group") bad("Unknown kind");
  if (r.members.length === 0) bad("At least one member is needed");
  for (const m of r.members) {
    if (!AGE_BANDS.includes(m.ageBand)) bad(`Unknown age band ${m.ageBand}`);
  }
}

/** The benefit lines shown to a client, in a fixed order. */
export function planTerms(p: MedicalPlan): string[] {
  const cover = (label: string, limit: Fils, months?: number): string =>
    limit === ZERO ? `${label}: not covered`
      : `${label}: up to ${aed(limit)}` +
        (months === undefined || months === 0 ? ""
          : `, after ${months} months`);
  return [
    `Annual limit: ${aed(p.annualLimit)}`,
    `Network: ${p.networkTier}`,
    `Outpatient co-pay: ${pctText(p.outpatientCopayBp)}`,
    `Deductible: ${aed(p.deductible)}`,
    cover("Maternity", p.maternityLimit, p.waitingMonths.maternity),
    cover("Dental", p.dentalLimit),
    cover("Optical", p.opticalLimit),
    `Waiting period for pre-existing conditions: ` +
      `${p.waitingMonths.preExisting} months`,
  ];
}

/**
 * One plan's yearly premium for everyone in the risk: each member's
 * band premium times the emirate factor (half up to the fil), summed;
 * then, for a group, the group discount (half up). VAT 5% half up.
 */
export function rateMedical(risk: MedicalRisk, p: MedicalPlan): MedicalRating {
  checkRisk(risk);
  needMoney(p.deductible, "deductible");
  const no = (...reasons: string[]): Ineligible => ({ eligible: false,
    insurerId: p.insurerId, insurerName: p.insurerName, reasons });
  if (p.segment !== risk.kind) {
    return no(`${p.planName} is for ${p.segment === "group"
      ? "companies" : "individuals and families"}.`);
  }
  if (!p.emirates.includes(risk.emirate)) {
    // "abu_dhabi" reads "Abu Dhabi".
    const where = risk.emirate.split("_").map((w) =>
      w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    return no(`${p.planName} is not sold in ${where}.`);
  }
  if (risk.members.length < p.minMembers) {
    return no(`${p.planName} needs at least ${p.minMembers} members.`);
  }
  const factor = p.emirateFactorsBp[risk.emirate] ?? 10_000;
  const why: string[] = [];
  const members: MedicalMemberLine[] = [];
  for (const [index, m] of risk.members.entries()) {
    const base = p.premiumByBand[m.ageBand];
    if (base === undefined) {
      return no(`${p.planName} does not cover the ${m.ageBand} age band.`);
    }
    const premium = bp(needMoney(base, "member premium"), factor);
    members.push({ index, relation: m.relation, ageBand: m.ageBand,
      premium });
    why.push(`Member ${index + 1} (${m.relation}, ${m.ageBand}): ` +
      `${aed(base)} at ${pctText(factor)} for the emirate is ` +
      `${aed(premium)}.`);
  }
  const grossPremium = sumFils(members.map((m) => m.premium));
  why.push(`${members.length} members add up to ${aed(grossPremium)}.`);
  let groupDiscount = ZERO;
  if (risk.kind === "group") {
    let best: { minMembers: number; discountBp: number } | undefined;
    for (const d of p.groupDiscounts) {
      if (d.minMembers <= members.length &&
        (best === undefined || d.minMembers > best.minMembers)) best = d;
    }
    if (best !== undefined) {
      groupDiscount = bp(grossPremium, best.discountBp);
      why.push(`Group discount of ${pctText(best.discountBp)} for ` +
        `${members.length} members: ${aed(groupDiscount)}.`);
    }
  }
  const premium = sumFils([grossPremium, -groupDiscount as Fils]);
  const vat = vatOf(premium);
  why.push(`VAT at 5% on ${aed(premium)} is ${aed(vat)} ` +
    "(rounded half up to the fil).");
  return { eligible: true, line: "medical", insurerId: p.insurerId,
    insurerName: p.insurerName, planId: p.planId, planName: p.planName,
    members, grossPremium, groupDiscount, premium, subtotal: premium, vat,
    total: sumFils([premium, vat]), excess: p.deductible,
    terms: planTerms(p), why };
}
