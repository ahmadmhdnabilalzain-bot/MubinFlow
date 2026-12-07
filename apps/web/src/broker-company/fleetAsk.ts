import { addDays, type Fils } from "@payroll/engine";
import type { BrokerBook } from "../demo/data/adapter";
import {
  defaultEffective, effectiveProblem, fleetBody, fleetFigures,
} from "../broker-fleets/endorse";
import { annualOf, riskOf, rowAnnual } from "../broker-fleets/pricing";
import { fleetByKey } from "../broker-fleets/rules";
import type { FleetEndorsement, FleetVehicle } from "../broker-fleets/state";
import { fleetView } from "../broker-fleets/view";
import type { Role } from "../demo/state";
import type { FleetRequestIn } from "./state";

/**
 * A company's request to add or remove a vehicle, worked out as the
 * staff fleet page's own endorsement (the same pro-rata, the same
 * multi-car discount) so the handler finds it there with its steps.
 * The company is never shown the figure. Pure: the book, the fleet's
 * endorsements and the demo's day in; the request or the reason out.
 */
export interface FleetAsk {
  clientId: string;
  by: string;
  role: Role;
  today: string;
  effectiveOn: string;
  endorsements: readonly FleetEndorsement[];
}

const REASON = "This vehicle change cannot be sent yet. Please try " +
  "again or message your account handler.";

/** True when a change of this kind for this vehicle is already open. */
const waiting = (list: readonly FleetEndorsement[], kind: "add" | "remove",
  vehicleId: string): boolean => list.some((e) => !e.undone &&
  e.kind === kind && e.vehicle.id === vehicleId);

const WAITING = (plate: string): string =>
  `A change for ${plate} is already with your account handler.`;

/** The fleet of a company in the book, or null. */
const fleetOf = (book: BrokerBook, clientId: string) =>
  fleetByKey(book, `company:${clientId}`);

/** A request to add a vehicle the company described. */
export function addRequest(book: BrokerBook, a: FleetAsk, v: {
  make: string; model: string; year: number; valueFils: Fils;
  plate: string }): { request: FleetRequestIn } | { error: string } {
  const g = fleetOf(book, a.clientId);
  if (g === null) return { error: REASON };
  const view = fleetView(book, g, a.endorsements);
  if (view.insurerId === null || view.policyId === null ||
    view.clientId === null || view.start === null || view.end === null) {
    return { error: REASON };
  }
  const bad = effectiveProblem(a.effectiveOn, view.start, view.end,
    a.today);
  if (bad !== null) return { error: bad };
  const id = `bfv-co-${v.plate.replace(/\W/g, "").toLowerCase()}`;
  if (waiting(a.endorsements, "add", id)) {
    return { error: WAITING(v.plate) };
  }
  const owner = book.clients.find((c) => c.id === a.clientId);
  const vehicle: FleetVehicle = { id, plate: v.plate, make: v.make,
    model: v.model, year: v.year, vehicleClass: "van", use: "business",
    valueFils: v.valueFils,
    registrationExpiry: addDays(a.effectiveOn, 365) };
  const priced = annualOf(book, view.insurerId, riskOf(vehicle,
    owner?.emirate ?? "Dubai", "business"), a.today);
  if (typeof priced === "string") return { error: priced };
  const figures = fleetFigures("add", priced.annualFils, view.count,
    view.start, view.end, a.effectiveOn);
  return { request: { companyId: a.clientId, kind: "fleet-add",
    vehicle: { ...v }, vehicleId: null, plate: v.plate,
    effectiveOn: a.effectiveOn, note: "", by: a.by, on: a.today,
    endorsement: fleetBody({ kind: "add", groupKey: g.key,
      clientId: view.clientId, policyId: view.policyId,
      effectiveOn: a.effectiveOn, vehicle, figures,
      stamp: { by: `${a.by} (company)`, role: a.role,
        on: a.today } }) } };
}

/** A request to take a vehicle of the fleet off the policy. */
export function removeRequest(book: BrokerBook, a: FleetAsk,
  vehicleId: string): { request: FleetRequestIn } | { error: string } {
  const g = fleetOf(book, a.clientId);
  if (g === null) return { error: REASON };
  const view = fleetView(book, g, a.endorsements);
  const row = view.rows.find((r) => r.id === vehicleId);
  if (row === undefined || view.insurerId === null ||
    view.policyId === null || view.clientId === null ||
    view.start === null || view.end === null) return { error: REASON };
  const bad = effectiveProblem(a.effectiveOn, view.start, view.end,
    a.today);
  if (bad !== null) return { error: bad };
  if (waiting(a.endorsements, "remove", vehicleId)) {
    return { error: WAITING(row.plate) };
  }
  const priced = rowAnnual(book, row, view.insurerId, a.today);
  if (typeof priced === "string") return { error: priced };
  const figures = fleetFigures("remove", priced.annualFils, view.count,
    view.start, view.end, a.effectiveOn);
  return { request: { companyId: a.clientId, kind: "fleet-remove",
    vehicle: null, vehicleId, plate: row.plate,
    effectiveOn: a.effectiveOn, note: "", by: a.by, on: a.today,
    endorsement: fleetBody({ kind: "remove", groupKey: g.key,
      clientId: view.clientId, policyId: row.policyId ?? view.policyId,
      effectiveOn: a.effectiveOn, vehicle: row.vehicle, figures,
      stamp: { by: `${a.by} (company)`, role: a.role,
        on: a.today } }) } };
}

/** The effective day a form starts on, kept inside the policy year. */
export const startDay = (book: BrokerBook, clientId: string,
  today: string): string => {
  const g = fleetOf(book, clientId);
  if (g === null) return today;
  const v = fleetView(book, g, []);
  return v.start === null || v.end === null ? today
    : defaultEffective(today, v.start, v.end);
};
