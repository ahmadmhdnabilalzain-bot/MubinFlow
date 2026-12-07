import type { Fils } from "@payroll/engine";
import type { Role } from "../demo/state";
import {
  nextStatus, type GmFigures, type GmStatus, type GmStep,
} from "../broker-group-medical/state";

/**
 * A fleet renewal started in one step (W8). One record per fleet, keyed
 * by the group key; undoing a start removes it and the trail keeps both
 * lines. It names no amount and no person: the trail says who acted
 * and their role. The quotation that prices the renewal is W12b's job;
 * this slice only records that the producer started it.
 */
export interface FleetRenewal {
  groupKey: string;
  vehicleCount: number;
  /** ISO date: the demo's today. */
  startedOn: string;
  role: Role;
  /** The renewal quotation this start opened, when there is one. */
  quoteId?: string;
}

/** Who took a step on a fleet endorsement, and the demo's day. */
export interface FleetStamp {
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
}

/** The vehicle an endorsement adds or removes. */
export interface FleetVehicle {
  id: string;
  plate: string;
  make: string;
  model: string;
  year: number;
  vehicleClass: string;
  use: "private" | "business";
  valueFils: Fils;
  /** ISO date. */
  registrationExpiry: string;
}

export type FleetEndorseKind = "add" | "remove";

/** The figures a fleet endorsement was worked from, in whole fils. */
export interface FleetFigures extends GmFigures {
  /** Vehicles in the fleet that set the discount band. */
  fleetSize: number;
  discountBps: number;
  discountFils: Fils;
  /** The vehicle's annual premium after the multi-car discount. */
  netAnnualFils: Fils;
}

/** One add or remove, with its states (the shared endorsement states:
 * requested, sent to the insurer, confirmed, invoiced or credited,
 * applied). The insurer is a simulated outside system. */
export interface FleetEndorsement extends FleetStamp, FleetFigures {
  id: string;
  groupKey: string;
  clientId: string;
  policyId: string;
  kind: FleetEndorseKind;
  effectiveOn: string;
  vehicle: FleetVehicle;
  status: GmStatus;
  /** The company contact who asked for it in the client app, when the
   * company raised it (the staff page reads "Requested by the company");
   * absent when the broker's own staff raised it. */
  requestedBy?: string;
  trail: GmStep[];
  undone: boolean;
}

export type FleetBody = Omit<FleetEndorsement, "id" | "status" | "trail" |
  "undone">;

export interface BrokerFleetSlice {
  brokerFleetRenewals: Readonly<Record<string, FleetRenewal>>;
  /** Vehicles added or removed in the demo, newest first. */
  brokerFleetEndorsements: readonly FleetEndorsement[];
  nextFleetEndorsement: number;
}

export type BrokerFleetAction =
  | { type: "broker-fleet-renew"; renewal: FleetRenewal }
  | { type: "broker-fleet-renew-undo"; groupKey: string }
  | { type: "broker-fleet-endorse"; endorsement: FleetBody }
  | { type: "broker-fleet-advance"; id: string; to: GmStatus;
    step: FleetStamp }
  | { type: "broker-fleet-endorse-undo"; id: string };

/** Once a charge or credit is in the accounts it is not undone here. */
const UNDOABLE: readonly GmStatus[] = ["requested", "sent-to-insurer",
  "confirmed"];

export const fleetEndorsementId = (n: number): string =>
  `bfl-end-${String(n).padStart(3, "0")}`;

export const BROKER_FLEET_INITIAL: BrokerFleetSlice = {
  brokerFleetRenewals: {},
  brokerFleetEndorsements: [],
  nextFleetEndorsement: 1,
};

export function reduceBrokerFleet<S extends BrokerFleetSlice>(s: S,
  a: BrokerFleetAction): S {
  switch (a.type) {
    case "broker-fleet-renew":
      return { ...s, brokerFleetRenewals: { ...s.brokerFleetRenewals,
        [a.renewal.groupKey]: a.renewal } };
    case "broker-fleet-renew-undo": {
      const rest = { ...s.brokerFleetRenewals };
      delete rest[a.groupKey];
      return { ...s, brokerFleetRenewals: rest };
    }
    case "broker-fleet-endorse": {
      const v = a.endorsement.vehicle.id;
      const open = s.brokerFleetEndorsements.some((e) => !e.undone &&
        e.kind === a.endorsement.kind && e.vehicle.id === v);
      if (open) return s;
      const e: FleetEndorsement = { ...a.endorsement,
        id: fleetEndorsementId(s.nextFleetEndorsement),
        status: "requested", undone: false,
        trail: [{ by: a.endorsement.by, role: a.endorsement.role,
          on: a.endorsement.on, status: "requested" }] };
      return { ...s, nextFleetEndorsement: s.nextFleetEndorsement + 1,
        brokerFleetEndorsements: [e, ...s.brokerFleetEndorsements] };
    }
    case "broker-fleet-advance":
      return { ...s, brokerFleetEndorsements: s.brokerFleetEndorsements
        .map((e) => e.id === a.id && !e.undone &&
          nextStatus(e.status, e.totalFils) === a.to
          ? { ...e, status: a.to, trail: [...e.trail,
            { ...a.step, status: a.to }] } : e) };
    case "broker-fleet-endorse-undo":
      return { ...s, brokerFleetEndorsements: s.brokerFleetEndorsements
        .map((e) => e.id === a.id && UNDOABLE.includes(e.status)
          ? { ...e, undone: true } : e) };
  }
}

/** The renewal started for a fleet, if any. */
export function renewalOf(s: BrokerFleetSlice, key: string)
  : FleetRenewal | null {
  return s.brokerFleetRenewals[key] ?? null;
}
