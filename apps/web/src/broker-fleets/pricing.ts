import type { Fils } from "@payroll/engine";
import { panel } from "../broker-quotes/panel";
import { classOf, emirateKey } from "../broker-quotes/adapter";
import { yearOf } from "../broker-quotes/risk";
import { rateMotor, type MotorRisk } from "../quotebuilder";
import type { BrokerBook, Vehicle } from "../demo/data/adapter";
import { IN_FORCE } from "../demo/data/adapter";
import type { FleetVehicle } from "./state";

/**
 * A vehicle's annual premium under the fleet's own rating: the sample
 * insurer panel's table for the insurer that holds the fleet's cover,
 * worked by the quotation builder's pure rating (the same figures a
 * quotation shows). A vehicle with a policy of its own keeps that
 * policy's premium. Nothing here says an insurer has agreed a figure.
 */
export interface Priced {
  annualFils: Fils;
  /** Where the figure comes from, in words. */
  basis: string;
}

/** The vehicle as the rating's risk (the fleet's owner, a fleet driver
 * profile: the data set rates fleets at driver age 38, 3 clear years). */
export function riskOf(v: FleetVehicle | Vehicle, ownerEmirate: string,
  use: "private" | "business"): MotorRisk {
  const klass = "vehicleClass" in v ? v.vehicleClass : v.class;
  return { line: "motor", vehicleClass: classOf(klass),
    valueFils: v.valueFils, year: v.year, use, driverAge: 38,
    yearsNoClaim: 3, cover: "comprehensive",
    emirate: emirateKey(ownerEmirate) };
}

/** The live policy that insures the fleet's first vehicle (its lead). */
export function leadPolicy(book: BrokerBook, policyIds: readonly string[]) {
  return book.policies.find((p) => policyIds.includes(p.id) &&
    IN_FORCE.includes(p.status));
}

/** The annual premium of a vehicle, or why it cannot be rated. */
export function annualOf(book: BrokerBook, insurerId: string,
  risk: MotorRisk, today: string): Priced | string {
  const table = panel().motor.find((t) => t.insurerId === insurerId);
  if (table === undefined) return "No rating table for this insurer.";
  const r = rateMotor(risk, table, { asOfYear: yearOf(today) });
  if (!r.eligible) return r.reasons.join(" ");
  return { annualFils: r.premium, basis: `${r.insurerName} rating, ` +
    "comprehensive, fleet driver profile" };
}

/** A vehicle's own premium when a live policy covers only it, else the
 * rating's figure; a string says why neither exists. */
export function vehicleAnnual(book: BrokerBook, v: Vehicle,
  insurerId: string, today: string): Priced | string {
  const own = book.policies.find((p) => IN_FORCE.includes(p.status) &&
    p.kind.startsWith("motor_") && p.vehicleIds.length === 1 &&
    p.vehicleIds[0] === v.id);
  if (own !== undefined) {
    return { annualFils: own.premiumFils,
      basis: `Policy ${own.policyNo} premium` };
  }
  const owner = book.clients.find((c) => c.id === v.ownerId);
  return annualOf(book, insurerId, riskOf(v, owner?.emirate ?? "Dubai",
    v.use), today);
}

/** The annual premium a fleet row stands for: the figure its adding
 * was worked from, else the vehicle's own policy or the rating's. */
export function rowAnnual(book: BrokerBook, row: { id: string;
  addedBy: { annualFils: Fils } | null }, insurerId: string,
  today: string): Priced | string {
  if (row.addedBy !== null) {
    return { annualFils: row.addedBy.annualFils,
      basis: "The figure it was added at" };
  }
  const v = book.vehicles.find((x) => x.id === row.id);
  return v === undefined ? "Vehicle not found."
    : vehicleAnnual(book, v, insurerId, today);
}
