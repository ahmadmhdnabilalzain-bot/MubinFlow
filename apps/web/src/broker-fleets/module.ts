import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { brokerFleetAudit } from "./audit";
import {
  BROKER_FLEET_INITIAL,
  type BrokerFleetAction,
  type BrokerFleetSlice,
  reduceBrokerFleet,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerFleetSlice {}
  interface ActionMap { brokerFleets: BrokerFleetAction }
  interface SectionMap { "broker-fleets": true }
}

const TYPES = {
  "broker-fleet-renew": true,
  "broker-fleet-renew-undo": true,
  "broker-fleet-endorse": true,
  "broker-fleet-advance": true,
  "broker-fleet-endorse-undo": true,
} as const;

/**
 * Fleets for the broker edition (W8). On for the broker sector only:
 * `sectors` keeps it off for the bank, the insurer and the SME demos,
 * so no bank seat ever sees a link or a page of it.
 */
export default defineModule({
  id: "broker-fleets",
  title: "Broker fleets",
  sectors: ["broker"],
  sections: ["broker-fleets"],
  slices: () => [
    slice<BrokerFleetAction>({ id: "broker-fleets",
      initial: BROKER_FLEET_INITIAL, types: TYPES,
      reduce: reduceBrokerFleet }),
  ],
  areas: () => [{ group: "broker-fleets", areas: AREAS }],
  audit: () => [audit<BrokerFleetAction>(TYPES, (a, c) =>
    brokerFleetAudit(a, c))],
});
