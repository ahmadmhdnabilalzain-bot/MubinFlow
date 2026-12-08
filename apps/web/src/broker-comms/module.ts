import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { brokerCommsAudit } from "./audit";
import {
  BROKER_COMMS_INITIAL,
  type BrokerCommsAction,
  type BrokerCommsSlice,
  reduceBrokerComms,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerCommsSlice {}
  interface ActionMap { brokerComms: BrokerCommsAction }
  interface SectionMap { "broker-comms": true }
}

const TYPES = { "broker-comms-send": true,
  "broker-comms-receive": true } as const;

/**
 * Broker client communications (broker edition, W5): one timeline of
 * calls, texts, emails and WhatsApp chats per client, a call log that
 * records a call only with consent, and message templates. Every send
 * is simulated and says so. On for the broker sector only: `sectors`
 * keeps it off for the bank, the insurer and the SME demos.
 */
export default defineModule({
  id: "broker-comms",
  title: "Broker client messages",
  sectors: ["broker"],
  sections: ["broker-comms"],
  slices: () => [
    slice<BrokerCommsAction>({ id: "broker-comms",
      initial: BROKER_COMMS_INITIAL, types: TYPES,
      reduce: reduceBrokerComms }),
  ],
  areas: () => [{ group: "broker-comms", areas: AREAS }],
  audit: () => [audit<BrokerCommsAction>(TYPES, (a, c) =>
    brokerCommsAudit(a, c))],
});
