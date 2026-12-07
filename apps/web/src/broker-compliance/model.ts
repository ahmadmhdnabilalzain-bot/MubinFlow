import type { Role } from "../demo/state";
import { diffDays } from "./source";
import type {
  BrokerClient, ClientDocument, ConsentPurpose, ConsentRecord, IsoDate,
} from "./source";

/**
 * Pure rules of the broker's audit and consent page (broker edition,
 * W11). No screen, no clock, no state: the page passes in the data and
 * the demo's date. Nothing here states a compliance result; it says
 * what was recorded, when, and what is still on file.
 */

/** The module id (module.ts and the tenant switch use it). */
export const MODULE_ID = "broker-compliance";

export const PURPOSES: readonly ConsentPurpose[] = [
  "marketing", "call_recording", "data_sharing",
];

/** Days before a document's expiry at which it is flagged. */
export const EXPIRY_WINDOW_DAYS = 60;

/** The seats (base roles) that see the page. Back-office grants open
 * their areas through nav/seats.ts, which this module does not edit. */
export const PAGE_ROLES: readonly Role[] = ["gm", "manager"];

/** The base roles for which the broker's second step at sign-in is
 * shown as on: principal, sales manager and producer. */
export const SECOND_STEP_ROLES: readonly Role[] = [
  "gm", "manager", "employee",
];

export type Channel = ConsentRecord["channel"];

/** Consent to be messaged on one channel. The data set holds none; the
 * page records them, so a withdrawal closes that channel for the client. */
export const CHANNEL_PURPOSES = ["channel_whatsapp", "channel_sms",
  "channel_email"] as const;
export type ChannelPurpose = (typeof CHANNEL_PURPOSES)[number];

/** Every kind of answer the broker's consent store holds. */
export type StoredPurpose = ConsentPurpose | ChannelPurpose;
export const STORED_PURPOSES: readonly StoredPurpose[] = [
  ...PURPOSES, ...CHANNEL_PURPOSES,
];

/** One consent answer, from the broker data set or recorded here. */
export interface ConsentNote {
  id: string;
  clientId: string;
  purpose: StoredPurpose;
  granted: boolean;
  /** ISO date and time, from the demo's calendar. */
  at: string;
  channel: Channel;
  /** A staff slot (data set) or a seat (recorded in this session). */
  who: string;
}

export const noteFromRecord = (r: ConsentRecord): ConsentNote => ({
  id: r.id, clientId: r.clientId, purpose: r.purpose, granted: r.granted,
  at: r.at, channel: r.channel, who: r.recordedBy,
});

export type ConsentStatus = "given" | "withdrawn" | "none";

export interface PurposeState {
  purpose: StoredPurpose;
  status: ConsentStatus;
  /** When the answer in force was recorded. */
  at: string | null;
  channel: Channel | null;
}

/** The answer in force for each purpose: the latest by time; when two
 * share a time, the one recorded later (later in the list) wins. */
export function consentFor(notes: readonly ConsentNote[],
  clientId: string, purposes: readonly StoredPurpose[] = PURPOSES)
  : PurposeState[] {
  return purposes.map((purpose) => {
    let last: ConsentNote | null = null;
    for (const n of notes) {
      if (n.clientId !== clientId || n.purpose !== purpose) continue;
      if (last === null || n.at >= last.at) last = n;
    }
    if (last === null) {
      return { purpose, status: "none", at: null, channel: null };
    }
    return { purpose, status: last.granted ? "given" : "withdrawn",
      at: last.at, channel: last.channel };
  });
}

/** Expiry flag of a document, against the demo's date. */
export type DocFlag = "expired" | "expiring" | "ok" | "none";

export function docFlag(d: ClientDocument, today: IsoDate): DocFlag {
  if (d.expiresOn === undefined) return "none";
  const left = diffDays(today, d.expiresOn);
  if (left < 0) return "expired";
  return left <= EXPIRY_WINDOW_DAYS ? "expiring" : "ok";
}

/** Days left before a document expires (negative once past). */
export const daysLeft = (d: ClientDocument, today: IsoDate): number | null =>
  d.expiresOn === undefined ? null : diffDays(today, d.expiresOn);

export interface DocCounts {
  total: number;
  expired: number;
  expiring: number;
}

export function docCounts(docs: readonly ClientDocument[],
  today: IsoDate): DocCounts {
  let expired = 0;
  let expiring = 0;
  for (const d of docs) {
    const f = docFlag(d, today);
    if (f === "expired") expired++;
    if (f === "expiring") expiring++;
  }
  return { total: docs.length, expired, expiring };
}

/** The broker's second step at sign-in, as this page shows it. */
export const secondStepOn = (sector: string, role: Role): boolean =>
  sector === "broker" && SECOND_STEP_ROLES.includes(role);

/** One line in the activity log. `at` is ISO (date or date and time),
 * so rows sort by plain string order. */
export interface ActivityRow {
  id: string;
  at: string;
  clientId: string | null;
  kind: "consent" | "document" | "audit";
  /** Plain words; never an amount. */
  what: string;
  who: string;
}

/** The newest first; ties keep the order they were given in. */
export function newestFirst(rows: readonly ActivityRow[]): ActivityRow[] {
  return rows.map((r, i) => ({ r, i }))
    .sort((a, b) => (a.r.at < b.r.at ? 1 : a.r.at > b.r.at ? -1 : a.i - b.i))
    .map((x) => x.r);
}

/** Clients by id, for the labels beside each record. */
export const nameIndex = (clients: readonly BrokerClient[]):
  Readonly<Record<string, string>> =>
  Object.fromEntries(clients.map((c) => [c.id, c.name]));
