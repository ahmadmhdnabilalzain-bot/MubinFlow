import { addPostingHook } from "../ledger/sources";
import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { brokerComAudit } from "./audit";
import { brokerCommissionHook } from "./postings";
import {
  BROKER_COM_INITIAL,
  type BrokerComAction,
  type BrokerComSlice,
  reduceBrokerCom,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerComSlice {}
  interface ActionMap { brokerCom: BrokerComAction }
  interface SectionMap { "broker-commissions": true }
}

// Registered for every tenant at import; [] unless the tenant is a broker.
addPostingHook((s) => brokerCommissionHook(s));

const TYPES = {
  "broker-com-resolve": true, "broker-com-unresolve": true,
  "broker-com-sign": true, "broker-com-unsign": true,
  "broker-com-receive": true, "broker-com-unreceive": true,
} as const;

/**
 * Broker commission (broker edition, W9a). On for the broker sector
 * only: a bank, insurer or SME company has no such page, link or tile.
 * It records what insurers owe the broker, checks each insurer's
 * statement against it, splits what was paid between producers, and
 * shows the 5% VAT on brokerage income. It pays nothing: Demo data, no
 * live connection to any insurer.
 */
export default defineModule({
  id: "broker-commission",
  title: "Broker commission",
  sectors: ["broker"],
  sections: ["broker-commissions"],
  slices: () => [
    slice<BrokerComAction>({ id: "broker-com", initial: BROKER_COM_INITIAL,
      types: TYPES, reduce: reduceBrokerCom }),
  ],
  areas: () => [{ group: "broker-commission", areas: AREAS }],
  audit: () => [audit<BrokerComAction>(TYPES, (a, c) =>
    brokerComAudit(a, c))],
});
