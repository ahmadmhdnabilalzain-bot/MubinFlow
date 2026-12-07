import type { Fils } from "@payroll/engine";
import type { ExceptionKind, ResolutionKind } from "./model";

/**
 * Which steps fit a line that does not match (CM1). One pure rule, so
 * the screen, the tests and the words say the same thing:
 * - the insurer paid LESS than expected, or left the line off: ask it
 *   to pay, accept its figure, hold, or dispute;
 * - the insurer paid MORE than expected: refund or offset, hold, and
 *   for a policy we do not hold, find the policy first;
 * - a clawback that differs: dispute, accept, hold (nothing to chase).
 */
export interface StepPlan {
  steps: ResolutionKind[];
  /** Plain words: why these steps are the ones offered. */
  why: string;
}

type Line = { kind: ExceptionKind; difference: Fils };

/** True when the insurer paid more than we expected on the line. */
export const overpaid = (e: { difference: Fils }): boolean =>
  e.difference < 0n;

export function stepPlan(e: Line): StepPlan {
  if (e.kind === "clawback") {
    return { steps: ["dispute", "accept", "hold"],
      why: "The insurer took back a different amount from the one we " +
        "worked out, so there is nothing to chase." };
  }
  if (e.kind === "not_in_book") {
    return { steps: ["refund", "own", "hold"],
      why: "The insurer paid on a policy we do not hold. Refund or " +
        "offset it, or find the policy and mark it as ours after " +
        "checking." };
  }
  if (overpaid(e)) {
    return { steps: ["refund", "accept", "hold"],
      why: "The insurer paid more than we expected." };
  }
  return { steps: ["chase", "accept", "hold", "dispute"],
    why: e.kind === "missing_policy"
      ? "The insurer left this line off its statement."
      : "The insurer paid less than we expected." };
}

export const stepsFor = (e: Line): ResolutionKind[] => stepPlan(e).steps;
