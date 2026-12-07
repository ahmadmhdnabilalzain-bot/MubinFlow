import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { bkExpAudit } from "./audit";
import {
  BKEXP_INITIAL,
  reduceBkExp,
  type BkExpAction,
  type BkExpSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BkExpSlice {}
  interface ActionMap { bkExp: BkExpAction }
  interface SectionMap { "broker-expiry": true }
}

const TYPES = {
  "bkexp-task": true, "bkexp-task-undo": true,
  "bkexp-remind": true, "bkexp-remind-undo": true,
} as const;

/**
 * Documents expiring (broker edition): Emirates IDs, visas and vehicle
 * registrations expiring in 30 days or expired, with a task for the
 * handler and a reminder to the client (simulated). ON for the broker
 * sector only. It sends nothing and states no rule of any authority.
 */
export default defineModule({
  id: "broker-expiry",
  title: "Documents expiring",
  sectors: ["broker"],
  sections: ["broker-expiry"],
  slices: () => [
    slice<BkExpAction>({ id: "bkexp", initial: BKEXP_INITIAL,
      types: TYPES, reduce: reduceBkExp }),
  ],
  areas: () => [{ group: "broker-expiry", areas: AREAS }],
  audit: () => [audit<BkExpAction>(TYPES, (a, c) => bkExpAudit(a, c))],
});
