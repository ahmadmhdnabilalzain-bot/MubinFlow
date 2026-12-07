import type { Actor } from "../reimburse/status";
import { EN, type WordKey } from "../reimburse/words";
import { tlCaseOf, tlState, type TlSlice, type TlState } from "./state";

/** Who acts next in a total loss, and the word of the step. */
export const TL_NEXT: Record<TlState, { actor: Actor; key: WordKey }> = {
  valuation: { actor: "employee", key: "tl.next.valuation" },
  checklist: { actor: "employee", key: "tl.next.checklist" },
  settled: { actor: "employee", key: "tl.next.settled" },
  closed: { actor: "nobody", key: "tl.next.closed" },
};

export interface TlWaiting {
  claimId: string;
  state: TlState;
  actor: Actor;
  line: string;
}

/** The total losses waiting for a seat (the claims officer is the
 * employee seat), for J1's Homes. */
export function tlWaiting(s: TlSlice, actor: Actor): TlWaiting[] {
  return Object.keys(s.brokerTotalLoss).sort().flatMap((claimId) => {
    const state = tlState(tlCaseOf(s, claimId));
    const next = TL_NEXT[state];
    return next.actor === actor
      ? [{ claimId, state, actor, line: EN[next.key] }] : [];
  });
}
