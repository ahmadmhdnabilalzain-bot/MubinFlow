import { fils, mulDiv, type Fils } from "@payroll/engine";
import type { GmAdded, GmFigures, GmKind } from "./state";
import {
  ageBandOf, ageOn, diffDays, medicalPremium,
  type GroupCompany,
} from "./source";

/**
 * Endorsements on a group medical policy, worked out in whole fils with
 * the engine (`mulDiv`, half up). A joiner or newborn adds cover from
 * the effective date to the policy's last day; a leaver takes it away
 * and the broker records a credit. The premium is net of VAT; VAT is
 * worked out on the net amount. Every step is returned so the screen
 * can show it ("Why this figure").
 */
export const VAT_BPS = 500n;

/** Days of cover left from `effectiveOn` to the last day, both counted. */
export const daysLeft = (end: string, effectiveOn: string): number =>
  diffDays(effectiveOn, end) + 1;

/** Days in the policy year, both ends counted. */
export const termOf = (start: string, end: string): number =>
  diffDays(start, end) + 1;

/** VAT on a net amount (a credit gives a negative VAT). */
export function vatOf(net: Fils): Fils {
  const abs = fils(net < 0n ? -net : net);
  const v = mulDiv(abs, VAT_BPS, 10000n, "HALF_UP");
  return fils(net < 0n ? -v : v);
}

/** Pro-rata premium, VAT and total for an annual premium (negative for
 * a credit). Pure and sign-symmetric: a credit is the exact opposite of
 * the same addition. */
export function workOut(annualFils: Fils, daysRemaining: number,
  termDays: number): GmFigures {
  const sign = annualFils < 0n ? -1n : 1n;
  const abs = fils(annualFils < 0n ? -annualFils : annualFils);
  const net = mulDiv(abs, BigInt(daysRemaining), BigInt(termDays),
    "HALF_UP");
  const pro = fils(sign * net);
  const vat = vatOf(pro);
  return { annualFils, daysRemaining, termDays, proRataFils: pro,
    vatFils: vat, totalFils: fils(pro + vat) };
}

export type StepKey = "annual" | "left" | "term" | "prorata" | "vat" |
  "total";

export interface Step {
  key: StepKey;
  /** Money in fils, or a number of days. */
  fils?: Fils;
  days?: number;
  /** The arithmetic in words, shown beside the figure. */
  how?: string;
}

/** Every step of the working, in order. */
export function stepsOf(f: GmFigures): Step[] {
  return [
    { key: "annual", fils: f.annualFils },
    { key: "left", days: f.daysRemaining },
    { key: "term", days: f.termDays },
    { key: "prorata", fils: f.proRataFils,
      how: `${String(f.daysRemaining)} / ${String(f.termDays)}` },
    { key: "vat", fils: f.vatFils, how: "5%" },
    { key: "total", fils: f.totalFils },
  ];
}

/** Why a date cannot be an effective date, or null. */
export function effectiveProblem(c: GroupCompany, on: string,
  today: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(on)) {
    return "Enter the effective date as year-month-day, for example " +
      "2026-11-01.";
  }
  if (on < c.policy.start || on > c.policy.end) {
    return `The effective date must fall inside the policy year ` +
      `(${c.policy.start} to ${c.policy.end}).`;
  }
  if (diffDays(today, on) < -60) {
    return "An endorsement cannot start more than 60 days in the past.";
  }
  return null;
}

/** What the member's annual premium is on the policy's plan. */
export const annualFor = (c: GroupCompany, dob: string, on: string): Fils =>
  medicalPremium(c.plan, ageOn(dob, on));

export interface NewMemberInput {
  name: string;
  relation: GmAdded["relation"];
  dependantOfId?: string;
  gender: GmAdded["gender"];
  dob: string;
  emiratesId: string;
  emirate: GmAdded["emirate"];
  visaExpiry: string;
  joinedOn: string;
}

export function memberOf(c: GroupCompany, id: string, i: NewMemberInput)
  : GmAdded {
  const annual = annualFor(c, i.dob, i.joinedOn);
  return { id, companyId: c.client.id, policyId: c.policy.id,
    name: i.name, relation: i.relation,
    ...(i.dependantOfId ? { dependantOfId: i.dependantOfId } : {}),
    gender: i.gender, dob: i.dob,
    ageBand: ageBandOf(ageOn(i.dob, i.joinedOn)),
    emiratesId: i.emiratesId, emirate: i.emirate,
    visaExpiry: i.visaExpiry, joinedOn: i.joinedOn,
    annualPremiumFils: annual };
}

/** The figures for adding a member from their joining date. */
export const additionFigures = (c: GroupCompany, m: GmAdded): GmFigures =>
  workOut(m.annualPremiumFils, daysLeft(c.policy.end, m.joinedOn),
    termOf(c.policy.start, c.policy.end));

/** The figures for a leaver: a credit for the days not used. */
export function leaverFigures(c: GroupCompany,
  m: { annualPremiumFils: Fils }, leftOn: string): GmFigures {
  const annual = m.annualPremiumFils;
  return workOut(fils(-annual), daysLeft(c.policy.end, leftOn),
    termOf(c.policy.start, c.policy.end));
}

export const kindOfJoiner = (m: GmAdded, on: string): GmKind =>
  m.relation === "child" && ageOn(m.dob, on) === 0 &&
    diffDays(m.dob, on) <= 90 ? "newborn" : "addition";
