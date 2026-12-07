import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { brokerConsentAudit } from "./audit";
import {
  BROKER_CONSENT_INITIAL,
  BROKER_CONSENT_TYPES,
  reduceBrokerConsent,
  type BrokerConsentAction,
  type BrokerConsentSlice,
} from "./state";
import { MODULE_ID } from "./model";

declare module "../demo/state" {
  interface DemoState extends BrokerConsentSlice {}
  interface ActionMap { brokerconsent: BrokerConsentAction }
  interface SectionMap { broker: true }
}

/**
 * Audit and consent for the broker (broker edition, W11): the activity
 * log for broker records, the consent answers per client (kept in the
 * broker's own store), the documents on file, and the second step at
 * sign-in as the broker's rule shows it. On for the broker company only
 * (`sectors`); the bank, insurer and sme never see a broker page.
 */
export default defineModule({
  id: MODULE_ID,
  title: "Audit and consent",
  sectors: ["broker"],
  // The one registered owner of the `broker` route section. The broker
  // shell (src/broker-shell) draws it and hands each page to its module.
  sections: ["broker"],
  slices: () => [
    slice<BrokerConsentAction>({ id: "broker-consent",
      initial: BROKER_CONSENT_INITIAL, types: BROKER_CONSENT_TYPES,
      reduce: reduceBrokerConsent }),
  ],
  areas: () => [{ group: "broker-compliance", areas: AREAS }],
  audit: () => [audit<BrokerConsentAction>(BROKER_CONSENT_TYPES,
    (a, c) => brokerConsentAudit(a, c))],
});
