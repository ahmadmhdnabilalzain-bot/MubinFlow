import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { funnelAudit } from "./audit";
import {
  FUNNEL_INITIAL, reduceFunnel, type BrokerFunnelSlice, type FunnelAction,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerFunnelSlice {}
  interface ActionMap { "broker-funnel": FunnelAction }
  interface SectionMap { "get-quote": true }
}

const TYPES = { "funnel-put": true, "funnel-restore": true } as const;

/**
 * The public quote journey (broker edition): a prospect opens a link
 * from a campaign message and, with no account, answers a short form,
 * adds the car's papers, sees quotes from the Demo insurer panel,
 * chooses one and pays. On for the broker sector only; a bank, insurer
 * or small company has no such route. Everything outside is simulated
 * and says so ("Demo: nothing is charged").
 */
export default defineModule({
  id: "broker-funnel",
  title: "Online quotes",
  sectors: ["broker"],
  sections: ["get-quote"],
  slices: () => [
    slice<FunnelAction>({ id: "broker-funnel", initial: FUNNEL_INITIAL,
      types: TYPES, reduce: reduceFunnel }),
  ],
  areas: () => [{ group: "broker-funnel", areas: AREAS }],
  audit: () => [audit<FunnelAction>(TYPES, (a, c) => funnelAudit(a, c))],
});
