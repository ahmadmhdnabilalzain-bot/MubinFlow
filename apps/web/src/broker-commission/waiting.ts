import { mismatchesToResolve } from "./counts";
import type { Resolutions, StatementCheck } from "./model";

/**
 * The shared Commission states (docs/briefs/BROKER-STATES.md): expected,
 * on-statement, matched or mismatch, resolved (signed off), received.
 * A line that waits on someone never reads as done: a mismatch stays a
 * mismatch until a step is taken, and is "resolved" only once taken.
 */
export type CommissionState = "expected" | "on-statement" | "matched" |
  "mismatch" | "resolved" | "received";

export const STATE_WORD: Record<CommissionState, string> = {
  expected: "Expected", "on-statement": "On the statement",
  matched: "Matched", mismatch: "Mismatch", resolved: "Resolved",
  received: "Received",
};

/**
 * The state of one line of a checked statement. `received` says the
 * statement's money was marked received; left out, it follows `signed`
 * (the earlier reading, kept for callers that have no received step).
 */
export function lineState(c: StatementCheck, exceptionId: string | null,
  res: Resolutions, signed: boolean, received: boolean = signed)
  : CommissionState {
  if (exceptionId === null) return received ? "received" : "matched";
  return res[exceptionId] !== undefined ? "resolved" : "mismatch";
}

export interface Waiting {
  seat: "gm" | "back-office";
  statementId: string;
  insurer: string;
  /** Lines to resolve, or 0 when only the sign-off is left. */
  open: number;
  word: string;
}

/**
 * Pending work by seat (the Homes list it). Back office waits to
 * resolve each open mismatch; the principal broker waits to sign off a
 * statement whose mismatches are all resolved.
 */
export function waitingFor(cs: readonly StatementCheck[],
  signed: Readonly<Record<string, unknown>>): Waiting[] {
  return cs.filter((c) => signed[c.statement.id] === undefined)
    .map((c): Waiting => c.open > 0
      ? { seat: "back-office", statementId: c.statement.id,
        insurer: c.insurer.name, open: c.open,
        word: `${c.insurer.name}: ${mismatchesToResolve(c.open)}` }
      : { seat: "gm", statementId: c.statement.id,
        insurer: c.insurer.name, open: 0,
        word: `${c.insurer.name}: waiting for the principal broker's ` +
          "sign-off" });
}
