import { addPostingHook } from "../ledger/sources";
import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { brokerPayComAudit } from "./audit";
import { brokerPayComHook } from "./postings";
import {
  BROKER_PAYCOM_INITIAL,
  type BrokerPayComAction,
  type BrokerPayComSlice,
  reduceBrokerPayCom,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerPayComSlice {}
  interface ActionMap { brokerPayCom: BrokerPayComAction }
  interface SectionMap { "broker-performance": true }
}

// Registered for every tenant at import; [] unless the tenant is a broker.
addPostingHook((s) => brokerPayComHook(s));

const TYPES = { "bpc-add": true, "bpc-undo": true } as const;

/**
 * Commission in pay (broker edition, BK2). On for the broker sector
 * only. HR adds the month's producer and account handler shares (from
 * the commission splits) to the October pay run as a Commission line
 * each, and can take it back; the principal broker and the sales team
 * manager read each person's performance against a target. Demo data;
 * nothing is paid or sent.
 */
export default defineModule({
  id: "broker-paycom",
  title: "Commission in pay",
  sectors: ["broker"],
  sections: ["broker-performance"],
  slices: () => [
    slice<BrokerPayComAction>({ id: "broker-paycom",
      initial: BROKER_PAYCOM_INITIAL, types: TYPES,
      reduce: reduceBrokerPayCom }),
  ],
  areas: () => [{ group: "broker-paycom", areas: AREAS }],
  audit: () => [audit<BrokerPayComAction>(TYPES, (a, c) =>
    brokerPayComAudit(a, c))],
});
