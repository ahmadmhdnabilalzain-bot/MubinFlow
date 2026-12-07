/* Garage repair milestones as a small forward-only state machine. */
import { MotorClaimError } from "./types";

export const MILESTONES = [
  "surveyor-inspection", "repair-order", "parts-ordered",
  "in-repair", "ready-for-collection",
] as const;
export type Milestone = (typeof MILESTONES)[number];

/** null means the repair has not started. */
export type MilestoneState = Milestone | null;

export const MILESTONE_LABELS: Record<Milestone, string> = {
  "surveyor-inspection": "Surveyor inspection",
  "repair-order": "Repair order (LPO) issued",
  "parts-ordered": "Parts ordered",
  "in-repair": "In repair",
  "ready-for-collection": "Ready for collection",
};

const CLIENT_MESSAGES: Record<Milestone, string> = {
  "surveyor-inspection":
    "The surveyor is inspecting your car. We will update you next.",
  "repair-order":
    "The insurer has issued the repair order (LPO). "
    + "The garage can now plan your repair.",
  "parts-ordered":
    "The garage has ordered the parts for your car.",
  "in-repair":
    "Your car is now in repair at the garage.",
  "ready-for-collection":
    "Good news: your car is ready for collection.",
};

export function clientMessage(step: Milestone): string {
  return CLIENT_MESSAGES[step];
}

/** The only move allowed from a state: the next step, or none. */
export function allowedMoves(state: MilestoneState): Milestone[] {
  const next = MILESTONES[state === null ? 0 : MILESTONES.indexOf(state) + 1];
  return next === undefined ? [] : [next];
}

export function canMove(state: MilestoneState, to: Milestone): boolean {
  return allowedMoves(state).includes(to);
}

export interface MilestoneMove {
  readonly state: Milestone;
  readonly message: string;
}

/** Moves to `to`, or throws: steps are never skipped or repeated. */
export function moveTo(state: MilestoneState, to: Milestone): MilestoneMove {
  if (!canMove(state, to)) {
    throw new MotorClaimError(
      `Cannot move from ${state ?? "not started"} to ${to}`,
    );
  }
  return { state: to, message: clientMessage(to) };
}
