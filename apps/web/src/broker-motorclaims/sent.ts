import type { Claim } from "./source";
import { baseCase, link, motorClaims, type BrokerBook } from "./source";
import type { Stepped } from "./flow";
import type { BrokerMcAction, McCase } from "./state";

/**
 * The claims desk sends a motor claim to the insurer: the claim's own
 * record says so (`McCase.sent`), the one place its state is kept
 * (BROKER-STATES: "sent-to-insurer"). Every reader of a motor claim's
 * state (the motor list and page, the desk, Client 360, the client app)
 * reads it from the store, so they agree. Pure: no clock, no store.
 */

/** The states a claim waits in to be sent (the desk's "to send"). */
const WAITING: readonly string[] = [
  "submitted", "received", "documents-complete"];

/** The record after the send. `kept` is what the store holds for the
 * claim, or null; then the record is made from the data set's claim. */
export function markSent(kept: McCase | null, base: McCase, at: string)
  : Stepped {
  const c = kept ?? { ...base, fromSend: true as const };
  return { step: "sent-to-insurer", next: { ...c, sent: at },
    what: `sent motor claim ${c.claimNo} to the insurer (simulated)` };
}

/** The record with the send taken back (the store removes a record the
 * send made; see state.ts). */
export function unmarkSent(c: McCase): Stepped {
  const { sent: _gone, fromSend: _made, ...rest } = c;
  return { step: "sent-undone", next: rest,
    what: `took back the send of motor claim ${c.claimNo}` };
}

/** The two store actions of one desk send: what to dispatch, and what
 * takes it back. Null for a claim the motor store cannot hold. */
export function sendActions(book: BrokerBook,
  cases: Readonly<Record<string, McCase>>, claimId: string, at: string)
  : { send: BrokerMcAction; undo: BrokerMcAction } | null {
  const kept = cases[claimId] ?? null;
  const claim = motorClaims(book).find((x) => x.id === claimId) ?? null;
  const policyId = kept?.policyId ?? claim?.policyId;
  if (policyId === undefined) return null;
  const l = link(book, policyId, claim);
  const base = kept ?? (l === null ? null : baseCase(l));
  if (base === null) return null;
  const s = markSent(kept, base, at);
  const u = unmarkSent(s.next);
  return {
    send: { type: "brokermc-step", step: s.step, next: s.next,
      what: s.what },
    undo: { type: "brokermc-step", step: u.step, next: kept === null
      ? u.next : { ...kept, sent: undefined } as McCase, what: u.what } };
}

/** The data set's claims with the desk's send written in, from the
 * motor store: status "sent-to-insurer" and its step on the history
 * (once, with the time of the send). A claim that has moved past the
 * send keeps its own status. */
export function withMotorSent(claims: readonly Claim[],
  cases: Readonly<Record<string, McCase>>): Claim[] {
  return claims.map((c) => {
    const at = cases[c.id]?.sent;
    if (at === undefined || !WAITING.includes(c.status)) return c;
    return { ...c, status: "sent-to-insurer", history: [...c.history, {
      status: "sent-to-insurer", at, by: c.handler,
      note: "Sent from the claims desk (simulated)." }] };
  });
}
