import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { brokerClientAudit } from "./audit";
import {
  BROKER_CLIENT_INITIAL,
  type BrokerClientAction,
  type BrokerClientSlice,
  reduceBrokerClient,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerClientSlice {}
  interface ActionMap { brokerClient: BrokerClientAction }
  interface SectionMap { client: true }
  interface SectionMap { "client-invite": true }
  interface SectionMap { "broker-access": true }
}

const TYPES = {
  "broker-invite-send": true, "broker-invite-open": true,
  "broker-invite-ready": true, "broker-invite-signed-in": true,
} as const;

/**
 * The broker's client app (W15a): the client seat's sections, the app
 * invite and the staff page that sends it. On for the broker sector
 * only; a bank, insurer or SME company has no client seat, no section
 * and no link. The access rules are in access.ts and scope.ts.
 */
export default defineModule({
  id: "broker-client",
  title: "Client app",
  sectors: ["broker"],
  sections: ["client", "client-invite", "broker-access"],
  slices: () => [
    slice<BrokerClientAction>({ id: "broker-client",
      initial: BROKER_CLIENT_INITIAL, types: TYPES,
      reduce: reduceBrokerClient }),
  ],
  areas: () => [{ group: "broker-client", areas: AREAS }],
  audit: () => [audit<BrokerClientAction>(TYPES, (a, c) =>
    brokerClientAudit(a, c))],
});
