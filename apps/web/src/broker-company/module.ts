import { audit, defineModule, slice } from "../kernel/define";
import { brokerCompanyAudit } from "./audit";
import {
  BROKER_COMPANY_INITIAL,
  type BrokerCompanyAction,
  type BrokerCompanySlice,
  reduceBrokerCompany,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerCompanySlice {}
  interface ActionMap { brokerCompany: BrokerCompanyAction }
  interface SectionMap { "get-quote": true }
}

const TYPES = {
  "bkco-fleet-request": true, "bkco-fleet-take": true,
  "bkco-quote-request": true,
} as const;

/**
 * The company side of the broker edition: what a company contact asks
 * for in the client app (a fleet change) and what a company asks for on
 * the public quote journey (`#/get-quote/fleet`, `#/get-quote/group-
 * medical`). On for the broker sector only. The pages are mounted by
 * the client shell (broker-client) and the public route (module.ui).
 */
export default defineModule({
  id: "broker-company",
  title: "Company clients",
  sectors: ["broker"],
  sections: ["get-quote"],
  slices: () => [
    slice<BrokerCompanyAction>({ id: "broker-company",
      initial: BROKER_COMPANY_INITIAL, types: TYPES,
      reduce: reduceBrokerCompany }),
  ],
  audit: () => [audit<BrokerCompanyAction>(TYPES, (a, c) =>
    brokerCompanyAudit(a, c))],
});
