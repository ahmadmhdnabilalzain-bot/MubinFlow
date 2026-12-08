import type {
  BrokerMessage, Channel, ConsentRecord, IsoDate, IsoDateTime,
} from "./source";
import type { SentMessage } from "./state";
import { consentSnapshot } from "../broker-compliance/store";
import type { ConsentNote } from "../broker-compliance/model";
import { plainText } from "../broker-links/text";

/**
 * One client's timeline (W5): the data set's calls, texts, emails and
 * WhatsApp chats, merged with what the broker sent in this session.
 * Every row names its channel, direction, time and one line. Pure: no
 * React, no clock; the same inputs give the same rows.
 */
export type RowKind = "call" | "message" | "quote_shared" | "quote_accepted"
  | "renewal_reminder" | "sent";

export interface TimelineRow {
  id: string;
  clientId: string;
  channel: Channel;
  direction: "in" | "out";
  at: IsoDateTime;
  day: IsoDate;
  time: string;
  kind: RowKind;
  summary: string;
  /** Staff code from the data set, or the seat that sent it here. */
  who: string;
  /** Calls only: minutes are shown as seconds / 60, rounded up. */
  durationSec: number | null;
  /** Calls only: the call was recorded. */
  recorded: boolean;
  /** Calls only: consent to record was in force (null for others). */
  consent: boolean | null;
  /** Sent in this session with the demo app, not in the data set. */
  simulated: boolean;
}

export const CHANNEL_WORD: Record<Channel, string> = {
  call: "Call", sms: "SMS", email: "Email", whatsapp: "WhatsApp",
};

export const cmpRows = (a: TimelineRow, b: TimelineRow): number =>
  a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1
    : a.id > b.id ? 1 : 0;

const kindOf = (m: BrokerMessage): RowKind =>
  m.channel === "call" ? "call" : (m.event ?? "message");

export function rowFromData(m: BrokerMessage): TimelineRow {
  const call = m.channel === "call";
  return {
    id: m.id, clientId: m.clientId, channel: m.channel,
    direction: m.direction, at: m.at, day: m.at.slice(0, 10),
    time: m.at.slice(11, 16), kind: kindOf(m),
    summary: plainText(m.subject !== undefined
      ? `${m.subject}: ${m.body}` : m.body),
    who: m.staff, durationSec: m.durationSec ?? null,
    recorded: m.recorded === true,
    consent: call ? m.recordingConsent === true : null,
    simulated: false,
  };
}

export function rowFromSent(s: SentMessage): TimelineRow {
  const call = s.channel === "call";
  return {
    id: s.id, clientId: s.clientId, channel: s.channel,
    direction: s.direction ?? "out",
    at: s.at, day: s.at.slice(0, 10), time: s.at.slice(11, 16),
    kind: "sent", summary: plainText(s.body), who: s.from ?? s.by,
    durationSec: null,
    recorded: s.recorded, consent: call ? s.consent : null,
    simulated: true,
  };
}

/** Every row, data first, then the session's, sorted oldest first. */
export function allRows(messages: readonly BrokerMessage[],
  sent: readonly SentMessage[]): TimelineRow[] {
  return [...messages.map(rowFromData), ...sent.map(rowFromSent)]
    .sort(cmpRows);
}

/** One client's rows, oldest first. */
export function threadOf(rows: readonly TimelineRow[], clientId: string)
  : TimelineRow[] {
  return rows.filter((r) => r.clientId === clientId);
}

/** The newest row of each client, and how many rows each has. */
export function latestByClient(rows: readonly TimelineRow[]): Map<string,
  { last: TimelineRow; count: number }> {
  const out = new Map<string, { last: TimelineRow; count: number }>();
  for (const r of rows) {
    const was = out.get(r.clientId);
    out.set(r.clientId, { last: r, count: (was?.count ?? 0) + 1 });
  }
  return out;
}

export interface ConsentView {
  granted: boolean;
  at: IsoDateTime;
}

/** The recording consent in force now: the newest answer, if any. It
 * reads the one consent store (the data set's answers, with any added
 * in this session). */
export function recordingConsentOf(consents: readonly ConsentRecord[],
  clientId: string, added: readonly ConsentNote[] = []): ConsentView | null {
  const st = consentSnapshot(consents, added, clientId).call_recording;
  return st.status === "none" || st.at === null ? null
    : { granted: st.status === "given", at: st.at };
}
