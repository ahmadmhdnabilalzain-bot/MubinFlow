import type { Channel, IsoDateTime } from "@payroll/demo-data/broker/types";
import type { DemoState, Role } from "../demo/state";
import type { TemplateId } from "./templates";

/**
 * What the broker sent from the communications screens in this session
 * (module `broker-comms`). Append-only: a sent message is a record, and
 * the store keeps it. Nothing leaves the app: every send is simulated.
 */
export interface SentMessage {
  /** "bc-0001": the position in the list, so ids never repeat. */
  id: string;
  clientId: string;
  channel: Channel;
  /** The demo's clock (a day and a time, no zone). */
  at: IsoDateTime;
  /** The seat that sent it. */
  by: Role;
  template: TemplateId | "free";
  body: string;
  /** Calls: recording consent was in force when the call was logged. */
  consent: boolean;
  /** Calls: recorded (only ever with consent). */
  recorded: boolean;
}

export interface BrokerCommsSlice {
  brokerSent: SentMessage[];
}

export type BrokerCommsAction = {
  type: "broker-comms-send";
  message: Omit<SentMessage, "id">;
};

export const BROKER_COMMS_INITIAL: BrokerCommsSlice = { brokerSent: [] };

export function reduceBrokerComms(s: DemoState, a: BrokerCommsAction)
  : DemoState {
  const id = `bc-${String(s.brokerSent.length + 1).padStart(4, "0")}`;
  return { ...s, brokerSent: [...s.brokerSent, { id, ...a.message }] };
}
