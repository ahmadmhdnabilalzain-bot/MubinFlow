import {
  addDays, fils, isValidIsoDate, mulDiv, type Fils,
} from "@payroll/engine";
import {
  daysLeft, termOf, workOut, VAT_BPS,
} from "../broker-group-medical/endorse";
import { multiCarBps } from "./rules";
import type { FleetBody, FleetFigures, FleetStamp, FleetVehicle,
  FleetEndorseKind } from "./state";

/**
 * Pro-rata endorsements on a fleet (W8), worked out in whole fils with
 * the same helpers group medical uses (`workOut`: half up, VAT 5% on the
 * net, a credit is the exact opposite of the same charge). The vehicle's
 * annual premium has the fleet's multi-car discount taken off first:
 * an added vehicle joins at the discount of the fleet it joins (its size
 * after), a removed one leaves at the discount it was charged (its size
 * before). Every step is returned so the screen can show "Why this
 * figure" in words. Pure: no React, no clock, no store.
 */
export { VAT_BPS };

/** The fleet size that sets the discount for this endorsement. */
export const bandSize = (kind: FleetEndorseKind, before: number): number =>
  kind === "add" ? before + 1 : before;

/** The figures for one add or remove (a remove is a credit). */
export function fleetFigures(kind: FleetEndorseKind, annual: Fils,
  fleetBefore: number, policyStart: string, policyEnd: string,
  effectiveOn: string): FleetFigures {
  const size = bandSize(kind, fleetBefore);
  const bps = multiCarBps(size);
  const off = mulDiv(annual, bps, 10000n, "HALF_UP");
  const net = fils(annual - off);
  const signed = kind === "remove" ? fils(-net) : net;
  const w = workOut(signed, daysLeft(policyEnd, effectiveOn),
    termOf(policyStart, policyEnd));
  return { ...w, annualFils: annual, fleetSize: size,
    discountBps: Number(bps), discountFils: off, netAnnualFils: net };
}

/** The endorsement body a screen hands the reducer. */
export function fleetBody(i: { kind: FleetEndorseKind; groupKey: string;
  clientId: string; policyId: string; effectiveOn: string;
  vehicle: FleetVehicle; figures: FleetFigures; stamp: FleetStamp })
  : FleetBody {
  return { kind: i.kind, groupKey: i.groupKey, clientId: i.clientId,
    policyId: i.policyId, effectiveOn: i.effectiveOn, vehicle: i.vehicle,
    ...i.figures, ...i.stamp };
}

export type FleetStepKey = "annual" | "discount" | "net" | "left" |
  "term" | "prorata" | "vat" | "total";

export interface FleetStep {
  key: FleetStepKey;
  fils?: Fils;
  days?: number;
  /** The arithmetic in words, shown beside the figure. */
  how?: string;
}

/** Every step of the working, in order, with its arithmetic in words. */
export function fleetSteps(f: FleetFigures): FleetStep[] {
  const pct = `${f.discountBps / 100}%`;
  return [
    { key: "annual", fils: f.annualFils },
    { key: "discount", fils: f.discountFils, how: `${pct} for ` +
      `${f.fleetSize} vehicles` },
    { key: "net", fils: f.netAnnualFils },
    { key: "left", days: f.daysRemaining },
    { key: "term", days: f.termDays },
    { key: "prorata", fils: f.proRataFils,
      how: `${f.daysRemaining} / ${f.termDays}` },
    { key: "vat", fils: f.vatFils, how: "5%" },
    { key: "total", fils: f.totalFils },
  ];
}

/** Why a date cannot be an effective date for this fleet, or null. */
export function effectiveProblem(on: string, start: string, end: string,
  today: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(on) || !isValidIsoDate(on)) {
    return "Enter the effective date as year-month-day, for example " +
      "2026-11-01.";
  }
  if (on < start || on > end) {
    return `The effective date must fall inside the policy year ` +
      `(${start} to ${end}).`;
  }
  if (on < addDays(today, -60)) {
    return "An endorsement cannot start more than 60 days in the past.";
  }
  return null;
}

/** Today, kept inside the policy year (the form's starting date). */
export const defaultEffective = (today: string, start: string,
  end: string): string => today < start ? start : today > end ? end : today;
