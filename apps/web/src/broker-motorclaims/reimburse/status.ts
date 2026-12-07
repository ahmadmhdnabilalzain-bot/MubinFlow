import { canSubmit } from "../../motorclaims";
import type { ReimbCase, ReimbSlice } from "./state";
import { caseOf } from "./state";
import { EN, type WordKey } from "./words";

/**
 * The states of a cash reimbursement, named as in the shared broker
 * vocabulary (docs/briefs/BROKER-STATES.md, "Motor claim"). A state that
 * waits on someone else never reads as done: "packet sent" is not "paid".
 */
export type ReimbState =
  | "documents-needed" | "documents-complete" | "packet-sent"
  | "insurer-reviewing" | "paid" | "declined";

/** Who acts next. "insurer" is a simulated outside system, not a seat. */
export type Actor = "employee" | "insurer" | "nobody";

export function reimbState(c: ReimbCase): ReimbState {
  if (c.reply !== null) return c.reply.state;
  if (c.submitted !== null) return "packet-sent";
  return canSubmit(c.docs) ? "documents-complete" : "documents-needed";
}

/** Who acts next, and the word of the next step. */
export const REIMB_NEXT: Record<ReimbState,
  { actor: Actor; key: WordKey }> = {
  "documents-needed": { actor: "employee",
    key: "rb.next.documents-needed" },
  "documents-complete": { actor: "employee",
    key: "rb.next.documents-complete" },
  "packet-sent": { actor: "insurer", key: "rb.next.packet-sent" },
  "insurer-reviewing": { actor: "insurer",
    key: "rb.next.insurer-reviewing" },
  paid: { actor: "nobody", key: "rb.next.paid" },
  declined: { actor: "employee", key: "rb.next.declined" },
};

export interface Waiting {
  claimId: string;
  state: ReimbState;
  actor: Actor;
  /** One plain line for a Home or To-do row. */
  line: string;
}

/** The reimbursements waiting for a seat: the claims officer is the
 * employee seat. J1's Homes list these; a claim nobody touched here is
 * not in the slice and is not listed. */
export function reimbWaiting(s: ReimbSlice, actor: Actor): Waiting[] {
  return Object.keys(s.brokerReimb).sort().flatMap((claimId) => {
    const state = reimbState(caseOf(s, claimId));
    const next = REIMB_NEXT[state];
    return next.actor === actor
      ? [{ claimId, state, actor, line: EN[next.key] }] : [];
  });
}
