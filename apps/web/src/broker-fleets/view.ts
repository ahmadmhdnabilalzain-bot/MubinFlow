import { fils, mulDiv, type Fils } from "@payroll/engine";
import { IN_FORCE, type BrokerBook } from "../demo/data/adapter";
import { leadPolicy } from "./pricing";
import { multiCarBps, type FleetGroup } from "./rules";
import type { FleetEndorsement, FleetVehicle } from "./state";

/**
 * One fleet as the broker sees it now: the data set's vehicles, plus
 * the vehicles added in the demo, minus those removed (an endorsement
 * that was taken back counts for nothing). Pure.
 */
export interface FleetRow {
  id: string;
  plate: string;
  label: string;
  registrationExpiry: string;
  /** The live policy that covers it, or null. */
  policyNo: string | null;
  policyId: string | null;
  vehicle: FleetVehicle;
  /** The endorsement that added it, when it was added in the demo. */
  addedBy: FleetEndorsement | null;
}

export interface FleetView {
  rows: FleetRow[];
  /** Vehicles taken off the fleet in the demo. */
  gone: { row: FleetRow; endorsement: FleetEndorsement }[];
  count: number;
  /** Live annual premium before the discount, adjusted by the demo. */
  motorPremiumFils: Fils;
  discountBps: number;
  discountFils: Fils;
  /** The fleet's insurer and policy year (its lead live policy). */
  insurerId: string | null;
  policyId: string | null;
  clientId: string | null;
  start: string | null;
  end: string | null;
}

const labelOf = (v: { year: number; make: string; model: string }):
  string => `${v.year} ${v.make} ${v.model}`;

export function fleetView(book: BrokerBook, g: FleetGroup,
  all: readonly FleetEndorsement[]): FleetView {
  const mine = all.filter((e) => e.groupKey === g.key && !e.undone);
  const removed = new Map(mine.filter((e) => e.kind === "remove")
    .map((e) => [e.vehicle.id, e]));
  const policyOf = (id: string) => book.policies.find((p) =>
    IN_FORCE.includes(p.status) && p.vehicleIds.includes(id));
  const base: FleetRow[] = book.vehicles.filter((v) =>
    g.vehicleIds.includes(v.id)).map((v) => ({ id: v.id, plate: v.plate,
    label: labelOf(v), registrationExpiry: v.registrationExpiry,
    policyNo: policyOf(v.id)?.policyNo ?? null,
    policyId: policyOf(v.id)?.id ?? null, addedBy: null,
    vehicle: { id: v.id, plate: v.plate, make: v.make, model: v.model,
      year: v.year, vehicleClass: v.class, use: v.use,
      valueFils: v.valueFils, registrationExpiry: v.registrationExpiry } }));
  const lead = leadPolicy(book, g.policyIds);
  const added: FleetRow[] = mine.filter((e) => e.kind === "add").map((e) =>
    ({ id: e.vehicle.id, plate: e.vehicle.plate,
      label: labelOf(e.vehicle),
      registrationExpiry: e.vehicle.registrationExpiry,
      policyNo: lead?.policyNo ?? null, policyId: lead?.id ?? null,
      vehicle: e.vehicle, addedBy: e }));
  const every = [...base, ...added];
  const rows = every.filter((r) => !removed.has(r.id));
  const gone = every.filter((r) => removed.has(r.id)).map((row) =>
    ({ row, endorsement: removed.get(row.id)! }));
  const sum = (kind: "add" | "remove"): bigint => mine
    .filter((e) => e.kind === kind).reduce((t, e) => t + e.annualFils, 0n);
  const premium = fils(g.motorPremiumFils + sum("add") - sum("remove"));
  const bps = multiCarBps(rows.length);
  return { rows, gone, count: rows.length, motorPremiumFils: premium,
    discountBps: Number(bps), discountFils: mulDiv(premium, bps, 10000n,
      "HALF_UP"), insurerId: lead?.insurerId ?? null,
    policyId: lead?.id ?? null, clientId: lead?.clientId ?? null,
    start: lead?.start ?? null, end: lead?.end ?? null };
}
