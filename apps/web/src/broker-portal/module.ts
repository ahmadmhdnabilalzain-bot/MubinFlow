import { audit, defineModule, slice } from "../kernel/define";
import { brokerPortalAudit } from "./audit";
import {
  BROKER_PORTAL_INITIAL,
  type BrokerPortalAction,
  type BrokerPortalSlice,
  reduceBrokerPortal,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerPortalSlice {}
  interface ActionMap { brokerPortal: BrokerPortalAction }
}

const TYPES = {
  "portal-claim-start": true, "portal-pay-link-open": true,
  "portal-pay": true, "portal-document-download": true,
  "portal-message-send": true,
} as const;

/**
 * The client app's pages and what a client does in them (W15b). The
 * pages are mounted by the client shell (broker-client); this module
 * keeps the log of actions and writes an audit line for each. On for
 * the broker sector only.
 */
export default defineModule({
  id: "broker-portal",
  title: "Client app pages",
  sectors: ["broker"],
  slices: () => [
    slice<BrokerPortalAction>({ id: "broker-portal",
      initial: BROKER_PORTAL_INITIAL, types: TYPES,
      reduce: reduceBrokerPortal }),
  ],
  audit: () => [audit<BrokerPortalAction>(TYPES, (a, c) =>
    brokerPortalAudit(a, c))],
});
