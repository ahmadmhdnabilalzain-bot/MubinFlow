import { fils, mulDiv, type Fils } from "@payroll/engine";
import { daysLeft, termOf, workOut } from "../broker-group-medical/endorse";
import type { GmFigures } from "../broker-group-medical/state";
import type { PropertyPolicy } from "./policy";
import { PROPERTY_INSURERS } from "./panel";
import { locationRate, premiumOf, propertyBasis } from "./rating";
import type { Location, Sums } from "./types";

/**
 * Changes to a property policy in its year: add a location, or change
 * a sum insured. The charge is the extra annual premium at the
 * policy's own rates, worked out pro rata for the days left (the same
 * arithmetic as the other endorsements, whole fils, half up, 5% VAT).
 * A lower sum gives a credit (negative).
 */
export type PropertyEndorseKind = "add-location" | "change-sum";

export interface EndorseFigures extends GmFigures {
  /** The extra annual premium before pro rata (negative for a credit). */
  annualFils: Fils;
}

const insurerOf = (p: PropertyPolicy) =>
  PROPERTY_INSURERS.find((i) => i.id === p.insurerId) ??
  PROPERTY_INSURERS[0]!;

/** The annual property premium of one location on this policy. */
export function annualOfLocation(p: PropertyPolicy, l: Location): Fils {
  const rate = locationRate(l, p.activity, 0, insurerOf(p));
  return premiumOf(propertyBasis(l, p.line === "factory"), rate);
}

const sumOf = (s: Sums): bigint => s.building + s.contents + s.fitOut +
  s.stock + s.machinery;

/** Days left from `on` to the policy's last day; at least 1. */
export const daysRemaining = (p: PropertyPolicy, on: string): number =>
  Math.max(1, daysLeft(p.end, on));

export function figuresForAdd(p: PropertyPolicy, l: Location, on: string)
  : EndorseFigures {
  return workOut(annualOfLocation(p, l), daysRemaining(p, on),
    termOf(p.start, p.end));
}

/** The location with its sums changed, and the pro-rata charge. */
export function figuresForChange(p: PropertyPolicy, locationId: string,
  next: Sums, on: string): { figures: EndorseFigures;
  location: Location } | null {
  const old = p.locations.find((x) => x.id === locationId);
  if (old === undefined) return null;
  const location: Location = { ...old, sums: next };
  const delta = fils(annualOfLocation(p, location) -
    annualOfLocation(p, old));
  return { figures: workOut(delta, daysRemaining(p, on),
    termOf(p.start, p.end)), location };
}

/** Why an effective date cannot be used, or null. */
export function effectiveProblem(p: PropertyPolicy, on: string,
  today: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(on)) return "Enter the date as " +
    "year-month-day.";
  if (on < p.start || on > p.end) return "The date must fall inside " +
    `the policy year (${p.start} to ${p.end}).`;
  const gap = Date.UTC(+on.slice(0, 4), +on.slice(5, 7) - 1,
    +on.slice(8, 10)) - Date.UTC(+today.slice(0, 4),
    +today.slice(5, 7) - 1, +today.slice(8, 10));
  if (gap < -60 * 86_400_000) return "A change cannot start more than " +
    "60 days in the past.";
  return null;
}

/** The share of the insured sum a change moves, in basis points. */
export const changeBp = (old: Sums, next: Sums): number => {
  const a = sumOf(old);
  return a === 0n ? 0 : Number(mulDiv(fils(sumOf(next) - a), 10000n,
    fils(a), "HALF_UP"));
};
