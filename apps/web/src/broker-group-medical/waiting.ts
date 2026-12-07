import type { BrokerGmSlice, GmEndorsement, GmStatus } from "./state";

/**
 * Who acts next on a group medical endorsement (BROKER-STATES.md rule
 * 2): the Homes and To-do lists ask here for "waiting for <seat>". The
 * insurer is an outside (simulated) system: a state waiting on it is
 * never read as done.
 */
export type Waiting = "handler" | "insurer" | "back-office";

const WHO: Record<GmStatus, Waiting | null> = {
  requested: "handler",
  "sent-to-insurer": "insurer",
  confirmed: "back-office",
  invoiced: "handler",
  credited: "handler",
  applied: null,
};

export const waitingOn = (status: GmStatus): Waiting | null => WHO[status];

/** The live endorsements waiting for `who` to act. */
export const waitingFor = (s: Pick<BrokerGmSlice, "gmEndorsements">,
  who: Waiting): GmEndorsement[] =>
  s.gmEndorsements.filter((e) => !e.undone && WHO[e.status] === who);
