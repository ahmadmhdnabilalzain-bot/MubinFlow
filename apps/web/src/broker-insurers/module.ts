import { addPostingHook } from "../ledger/sources";
import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { bkRemitAudit } from "./audit";
import { remitHook } from "./postings";
import {
  BKREMIT_INITIAL,
  reduceBkRemit,
  type BkRemitAction,
  type BkRemitSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BkRemitSlice {}
  interface ActionMap { bkRemit: BkRemitAction }
  interface SectionMap { "broker-insurers": true }
}

// Registered for every tenant at import; [] unless the tenant is a broker.
addPostingHook((s) => remitHook(s));

const TYPES = {
  "bkremit-prepare": true, "bkremit-release": true,
  "bkremit-unprepare": true, "bkremit-unrelease": true,
} as const;

/**
 * Insurer accounts (broker edition): the premium the broker collected
 * on each insurer's behalf, the commission it keeps, what was remitted
 * and what is still to remit, with a remittance the back office prepares
 * and the principal broker releases. ON for the broker sector only. It
 * pays nothing: the bank payment file is a Demo.
 */
export default defineModule({
  id: "broker-insurers",
  title: "Insurer accounts and premium remittance",
  sectors: ["broker"],
  sections: ["broker-insurers"],
  slices: () => [
    slice<BkRemitAction>({ id: "bkremit", initial: BKREMIT_INITIAL,
      types: TYPES, reduce: reduceBkRemit }),
  ],
  areas: () => [{ group: "broker-insurers", areas: AREAS }],
  audit: () => [audit<BkRemitAction>(TYPES, (a, c) =>
    bkRemitAudit(a, c))],
});
