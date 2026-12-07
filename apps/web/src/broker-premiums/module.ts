import { addPostingHook } from "../ledger/sources";
import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { bkPremAudit } from "./audit";
import { brokerHook } from "./postings";
import {
  BKPREM_INITIAL,
  reduceBkPrem,
  type BkPremAction,
  type BkPremSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BkPremSlice {}
  interface ActionMap { bkprem: BkPremAction }
  interface SectionMap { bkprem: true }
}

// Registered for every tenant at import (the hook list is global), and
// it returns [] unless the tenant is a broker: see postings.ts and the
// unit test that a bank tenant gets no broker journal.
addPostingHook((s) => brokerHook(s));

const TYPES = {
  "bkprem-link-new": true, "bkprem-link-pay": true,
  "bkprem-plan-new": true, "bkprem-client-pay": true,
  "bkprem-endorsement-invoice": true, "bkprem-cancel": true,
  "bkprem-cancel-send": true, "bkprem-cancel-undo": true,
} as const;

/**
 * Broker premiums (broker edition, W9b): premium invoices per policy,
 * payments, instalment plans, the past-due list, payment links from a
 * simulated provider, policy-event journals and cash flow by line of
 * business. ON for the broker sector only (`sectors`); OFF for bank,
 * insurer and sme. It states no rule of any authority and contacts no
 * outside service.
 */
export default defineModule({
  id: "broker-premiums",
  title: "Broker premiums and payment links",
  sectors: ["broker"],
  sections: ["bkprem"],
  slices: () => [
    slice<BkPremAction>({ id: "bkprem", initial: BKPREM_INITIAL,
      types: TYPES, reduce: reduceBkPrem }),
  ],
  areas: () => [{ group: "bkprem", areas: AREAS }],
  audit: () => [audit<BkPremAction>(TYPES, (a, c) =>
    bkPremAudit(a, c))],
});
