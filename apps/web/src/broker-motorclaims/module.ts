import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { brokerMcAudit } from "./audit";
import {
  BROKERMC_INITIAL, reduceBrokerMc, type BrokerMcAction, type BrokerMcSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerMcSlice {}
  interface ActionMap { brokermc: BrokerMcAction }
  interface SectionMap { "broker-motorclaims": true }
}

const TYPES = { "brokermc-step": true } as const;

/**
 * Motor claims for the broker: guided intake (police report reader,
 * guided photos, the policy rules banner), routing to one of three
 * scenarios, and the garage repair tracker. ON for the broker sector
 * only. Every outside party (police report reader, garages, insurer,
 * WhatsApp) is simulated with fictional data and says so on screen.
 */
export default defineModule({
  id: "broker-motorclaims",
  title: "Motor claims (broker)",
  sectors: ["broker"],
  sections: ["broker-motorclaims"],
  slices: () => [
    slice<BrokerMcAction>({ id: "brokermc", initial: BROKERMC_INITIAL,
      types: TYPES, reduce: reduceBrokerMc }),
  ],
  areas: () => [{ group: "service", areas: AREAS }],
  audit: () => [audit<BrokerMcAction>(TYPES, (a, c) =>
    brokerMcAudit(a, c))],
});
