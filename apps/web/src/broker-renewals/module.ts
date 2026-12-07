import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { brokerRenewalAudit } from "./audit";
import {
  BROKER_RENEWAL_INITIAL,
  type BrokerRenewalAction,
  type BrokerRenewalSlice,
  reduceBrokerRenewal,
} from "./state";
import { renewalNotes, renewalTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends BrokerRenewalSlice {}
  interface ActionMap { brokerRenewal: BrokerRenewalAction }
}

const TYPES = { "broker-renewal-close": true,
  "broker-renewal-remind": true } as const;

/**
 * Broker renewals (W2): policies ending in the next 90 days with their
 * 45, 30 and 15 day reminders, and the lapse list. On for the broker
 * sector only (`sectors`); every other company sees no link and the
 * route refuses. It owns the ONE renewal store: "Send reminder" (a
 * simulated send, logged), "Mark renewed" and "Mark lost" (with a
 * reason) are kept by policy, and Home, this page, the CRM overview and
 * renewals list and Client 360 read the same counts from it. It adds
 * the producer's bell and To-do rows.
 */
export default defineModule({
  id: "broker-renewals",
  title: "Renewals",
  sectors: ["broker"],
  areas: () => [{ group: "broker-renewals", areas: AREAS }],
  slices: () => [
    slice<BrokerRenewalAction>({ id: "broker-renewals",
      initial: BROKER_RENEWAL_INITIAL, types: TYPES,
      reduce: reduceBrokerRenewal }),
  ],
  audit: () => [audit<BrokerRenewalAction>(TYPES, (a, c) =>
    brokerRenewalAudit(a, c))],
  notes: () => [
    { id: "broker-renewals", place: "main",
      provide: (d, s) => renewalNotes(d, s) },
  ],
  tasks: () => [
    { id: "broker-renewals", provide: (d, s) => renewalTasks(d, s) },
  ],
});
