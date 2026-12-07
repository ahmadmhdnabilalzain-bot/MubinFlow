/* Follow-up timers. `now` is always passed in; no clock is read. */
import {
  MotorClaimError, type InsurerTargets,
} from "./types";

export type FollowUpStep = "register" | "repair-order";

const HOUR_MS = 3_600_000;

export function targetHours(
  targets: InsurerTargets,
  step: FollowUpStep,
): number {
  return step === "register"
    ? targets.hoursToRegister
    : targets.hoursToIssueRepairOrder;
}

export function dueAt(stepStartedAt: number, hours: number): number {
  if (!Number.isFinite(stepStartedAt) || !Number.isFinite(hours)
    || hours < 0) {
    throw new MotorClaimError("Start time and target hours must be valid");
  }
  return stepStartedAt + Math.round(hours * HOUR_MS);
}

/** Overdue only once `now` is past the due time (not at it). */
export function isOverdue(
  stepStartedAt: number,
  hours: number,
  now: number,
): boolean {
  if (!Number.isFinite(now)) {
    throw new MotorClaimError("The current time must be valid");
  }
  return now > dueAt(stepStartedAt, hours);
}

const STEP_TEXT: Record<FollowUpStep, string> = {
  register: "registering",
  "repair-order": "issuing the repair order for",
};

export function followUpText(
  insurer: string,
  claimRef: string,
  step: FollowUpStep,
): string {
  return `Dear ${insurer} claims team, a gentle reminder about `
    + `${STEP_TEXT[step]} claim ${claimRef}. `
    + "Could you please share an update? Thank you.";
}
