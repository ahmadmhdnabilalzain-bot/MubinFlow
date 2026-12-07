import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { deskAudit } from "./audit";
import {
  DESK_INITIAL, reduceDesk, type DeskAction, type DeskSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends DeskSlice {}
  interface ActionMap { "broker-claimdesk": DeskAction }
  interface SectionMap { "broker-claimdesk": true }
}

const TYPES = {
  "broker-claimdesk-dispatch": true, "broker-claimdesk-undispatch": true,
  "broker-claimdesk-followup": true, "broker-claimdesk-call": true,
  "broker-claimdesk-file": true, "broker-claimdesk-unfile": true,
  "broker-claimdesk-target": true, "broker-claimdesk-target-undo": true,
} as const;

/**
 * Broker claims desk (broker edition, W14): insurer communication and
 * follow-up for motor and medical claims. One-press dispatch of the
 * claim notification with its papers, a shared claims inbox that matches
 * each reply to its claim by reference (the rest waits in "to file"),
 * and follow-up timers per insurer read from the demo clock. On for the
 * broker sector only. Every send, reply and call is SIMULATED.
 */
export default defineModule({
  id: "broker-claimdesk",
  title: "Broker claims desk",
  sectors: ["broker"],
  sections: ["broker-claimdesk"],
  slices: () => [
    slice<DeskAction>({ id: "broker-claimdesk", initial: DESK_INITIAL,
      types: TYPES, reduce: reduceDesk }),
  ],
  areas: () => [{ group: "broker-claimdesk", areas: AREAS }],
  audit: () => [audit<DeskAction>(TYPES, (a, c) => deskAudit(a, c))],
});
