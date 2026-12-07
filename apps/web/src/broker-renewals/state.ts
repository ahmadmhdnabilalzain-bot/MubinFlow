import type { DemoState, Role } from "../demo/state";
import type { Channel, IsoDate } from "./source";

/**
 * The one renewal store (broker edition, W2). Every outcome ("Mark
 * renewed", "Mark lost") and every reminder logged from any page is
 * kept here, keyed by the POLICY. Home, the renewals page, the CRM
 * overview and renewals list, and Client 360 all read it through
 * `count.ts`, so one action moves every count.
 *
 * Simulated: a reminder is a record, nothing leaves the app.
 */

/** The short list a "Mark lost" asks for (stored by id). */
export const LOST_REASONS = [
  { id: "price", word: "Price" },
  { id: "other-broker", word: "Moved to another broker" },
  { id: "no-response", word: "No response from the client" },
  { id: "no-longer-needed", word: "Cover no longer needed" },
  { id: "left-uae", word: "Client has left the UAE" },
  { id: "other", word: "Another reason" },
] as const;

export type LostReasonId = (typeof LOST_REASONS)[number]["id"];

export const isLostReason = (x: string): x is LostReasonId =>
  LOST_REASONS.some((r) => r.id === x);

export const lostReasonWord = (id: string): string =>
  LOST_REASONS.find((r) => r.id === id)?.word ?? id;

/** The longest free note kept with a lost renewal. */
export const NOTE_MAX = 280;

export interface RenewalOutcome {
  policyId: string;
  clientId: string;
  outcome: "renewed" | "lost";
  /** Set for a lost renewal only. */
  reason: LostReasonId | null;
  note: string;
  by: Role;
  on: IsoDate;
}

export interface ReminderLogRow {
  /** "rr-0001": the position in the log, so ids never repeat. */
  id: string;
  policyId: string;
  clientId: string;
  channel: Channel;
  on: IsoDate;
  by: Role;
}

export interface BrokerRenewalStore {
  outcomes: RenewalOutcome[];
  reminders: ReminderLogRow[];
}

export interface BrokerRenewalSlice { brokerRenewal: BrokerRenewalStore }

export type BrokerRenewalAction =
  | { type: "broker-renewal-close"; outcome: RenewalOutcome }
  | { type: "broker-renewal-remind";
    reminder: Omit<ReminderLogRow, "id"> };

export const BROKER_RENEWAL_INITIAL: BrokerRenewalSlice = {
  brokerRenewal: { outcomes: [], reminders: [] },
};

/** Why an outcome cannot be recorded, or null when it can. */
export function outcomeError(o: RenewalOutcome): string | null {
  if (o.outcome === "lost" && (o.reason === null
    || !isLostReason(o.reason))) return "Pick a reason.";
  if (o.outcome === "lost" && o.reason === "other"
    && o.note.trim() === "") return "Say what the reason was.";
  if (o.note.length > NOTE_MAX) return "The note is too long.";
  return null;
}

export function reduceBrokerRenewal(s: DemoState,
  a: BrokerRenewalAction): DemoState {
  const cur = s.brokerRenewal;
  if (a.type === "broker-renewal-close") {
    if (outcomeError(a.outcome) !== null) return s;
    const o = { ...a.outcome, note: a.outcome.note.trim(),
      reason: a.outcome.outcome === "lost" ? a.outcome.reason : null };
    // One outcome per policy: the latest one stands.
    return { ...s, brokerRenewal: { ...cur, outcomes: [
      ...cur.outcomes.filter((x) => x.policyId !== o.policyId), o] } };
  }
  const id = `rr-${String(cur.reminders.length + 1).padStart(4, "0")}`;
  return { ...s, brokerRenewal: { ...cur,
    reminders: [...cur.reminders, { id, ...a.reminder }] } };
}
