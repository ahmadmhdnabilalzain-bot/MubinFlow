import type { DemoState, Role } from "../demo/state";
import type { ConsentPurpose } from "@payroll/demo-data/broker/types";
import type { Channel, ConsentNote } from "./model";

/**
 * The broker's own consent store (W11). Answers recorded in this
 * session are appended here, never mixed into the bank's consent
 * stores (messaging-channel, notice-channels), which are keyed to
 * employees. The data set's answers stay in the data set; the page
 * reads both. Append only: a change of mind is a new line.
 */
export interface BrokerConsentSlice {
  brokerConsentAdded: ConsentNote[];
}

export interface BrokerConsentRecord {
  type: "broker-consent-record";
  clientId: string;
  purpose: ConsentPurpose;
  granted: boolean;
  channel: Channel;
  /** The demo's date and time (ISO), from the page. */
  at: string;
  /** The seat that recorded it. */
  who: Role;
}

export type BrokerConsentAction = BrokerConsentRecord;

export const BROKER_CONSENT_INITIAL: BrokerConsentSlice = {
  brokerConsentAdded: [],
};

export const BROKER_CONSENT_TYPES = {
  "broker-consent-record": true,
} as const;

/** Appends one answer. Pure: the id counts the lines already kept. */
export function reduceBrokerConsent(s: DemoState,
  a: BrokerConsentAction): DemoState {
  const id = `bc-${s.brokerConsentAdded.length + 1}`;
  return { ...s, brokerConsentAdded: [...s.brokerConsentAdded, {
    id, clientId: a.clientId, purpose: a.purpose, granted: a.granted,
    at: a.at, channel: a.channel, who: a.who,
  }] };
}
