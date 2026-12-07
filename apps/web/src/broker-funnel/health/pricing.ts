import { fils, mulDiv, type Fils } from "@payroll/engine";
import type {
  Applicant, MemberPrice, Person, PlanPrice, VisaEmirate,
} from "./model";
import { BROKER_VAT_BPS, type OnlinePlan } from "./source";

/**
 * The price of one plan for everyone in the family. Pure: no clock (the
 * day is passed in), no state. Each member's premium is the plan's
 * premium for their age band, plus the maternity loading for a woman of
 * child-bearing age when the plan covers maternity, times the visa
 * emirate's factor (half up to the fil). The premiums add up to the
 * net; VAT is 5% on the net, half up (the engine's `mulDiv`).
 */

/** Whole years on `today` for a date of birth (both `YYYY-MM-DD`). */
export function ageOn(dob: string, today: string): number {
  const [by, bm, bd] = dob.split("-").map(Number) as [number, number,
    number];
  const [ty, tm, td] = today.split("-").map(Number) as [number, number,
    number];
  const had = tm > bm || (tm === bm && td >= bd);
  return ty - by - (had ? 0 : 1);
}

export type Band = "0-17" | "18-30" | "31-40" | "41-50" | "51-60" | "61+";

export function bandOf(age: number): Band {
  if (age <= 17) return "0-17";
  if (age <= 30) return "18-30";
  if (age <= 40) return "31-40";
  if (age <= 50) return "41-50";
  if (age <= 60) return "51-60";
  return "61+";
}

/** The maternity loading applies to a woman of 18 to 45 who is the
 * main member or the spouse. */
export const loadsMaternity = (p: Person, age: number): boolean =>
  p.gender === "female" && (p.relation === "self" ||
    p.relation === "spouse") && age >= 18 && age <= 45;

const FACTOR: Record<VisaEmirate, keyof OnlinePlan["emirateFactorBp"]> =
  { dubai: "dubai", "abu-dhabi": "abu-dhabi", northern: "northern" };

const bp = (x: Fils, factor: number): Fils =>
  mulDiv(x, BigInt(factor), 10000n, "HALF_UP");

export function priceFor(plan: OnlinePlan,
  a: Pick<Applicant, "people" | "emirate">, today: string)
  : PlanPrice | null {
  if (a.people.length === 0) return null;
  const factor = plan.emirateFactorBp[FACTOR[a.emirate]];
  const members: MemberPrice[] = a.people.map((p) => {
    const age = ageOn(p.dob, today);
    const band = bandOf(age);
    const base = plan.premiumByBandFils[band];
    const loading = plan.maternityLoadingBp > 0 && loadsMaternity(p, age)
      ? bp(base, plan.maternityLoadingBp) : fils(0n);
    const premium = bp(fils(base + loading), factor);
    return { personId: p.id, name: p.name, relation: p.relation, age,
      band, base, loading, factorBp: factor, premium };
  });
  const net = fils(members.reduce((s, m) => s + m.premium, 0n));
  const vat = mulDiv(net, BROKER_VAT_BPS, 10000n, "HALF_UP");
  return { members, net, vat, total: fils(net + vat) };
}

/** The average member's yearly price with VAT, half up to the fil. */
export const perMember = (p: PlanPrice): Fils =>
  mulDiv(p.total, 1n, BigInt(p.members.length), "HALF_UP");

export const EMIRATE_WORD: Record<VisaEmirate, string> = {
  dubai: "Dubai", "abu-dhabi": "Abu Dhabi",
  northern: "the Northern Emirates",
};

/** A factor in basis points as a percentage word ("106%"). */
export const factorText = (basisPoints: number): string =>
  `${(basisPoints / 100).toFixed(basisPoints % 100 === 0 ? 0 : 1)}%`;
