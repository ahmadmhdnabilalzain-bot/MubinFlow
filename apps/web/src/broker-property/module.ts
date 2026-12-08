import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { brokerPropertyAudit } from "./audit";
import {
  PROPERTY_INITIAL, reduceBrokerProperty, type BrokerPropertyAction,
  type BrokerPropertySlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerPropertySlice {}
  interface ActionMap { brokerProperty: BrokerPropertyAction }
  interface SectionMap { "broker-property": true }
}

const TYPES = {
  "bkp-request": true, "bkp-quote-put": true, "bkp-accept": true,
  "bkp-place": true, "bkp-confirm": true, "bkp-issue": true,
  "bkp-paid": true, "bkp-endorse": true, "bkp-endorse-advance": true,
  "bkp-endorse-undo": true, "bkp-claim": true,
  "bkp-claim-advance": true,
} as const;

/**
 * Company property for the broker edition: offices and shops, factories
 * and warehouses. On for the broker sector only. The public request
 * (`#/get-quote/property`), the staff pages (`#/broker-property`) and
 * the company's own page (`#/client/property`) are mounted by their
 * hosts; this module owns the state and the rules.
 */
export default defineModule({
  id: "broker-property",
  title: "Company property",
  sectors: ["broker"],
  sections: ["broker-property"],
  slices: () => [
    slice<BrokerPropertyAction>({ id: "broker-property",
      initial: PROPERTY_INITIAL, types: TYPES,
      reduce: reduceBrokerProperty }),
  ],
  areas: () => [{ group: "broker-property", areas: AREAS }],
  audit: () => [audit<BrokerPropertyAction>(TYPES, (a, c) =>
    brokerPropertyAudit(a, c))],
});
