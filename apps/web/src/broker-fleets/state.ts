import type { Role } from "../demo/state";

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
}

export interface BrokerFleetSlice {
  brokerFleetRenewals: Readonly<Record<string, FleetRenewal>>;
}

export type BrokerFleetAction =
  | { type: "broker-fleet-renew"; renewal: FleetRenewal }
  | { type: "broker-fleet-renew-undo"; groupKey: string };

export const BROKER_FLEET_INITIAL: BrokerFleetSlice = {
  brokerFleetRenewals: {},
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
  }
}

/** The renewal started for a fleet, if any. */
export function renewalOf(s: BrokerFleetSlice, key: string)
  : FleetRenewal | null {
  return s.brokerFleetRenewals[key] ?? null;
}
