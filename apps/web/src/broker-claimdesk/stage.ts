/* Where a claim stands with the insurer, and whether its follow-up
   target has passed. Pure: the clock comes in as milliseconds. Motor
   timers use the motor claims logic (W13c); medical claims reuse the
   same functions (dueAt, isOverdue) with their own step words. The
   states are the data set's (docs/briefs/BROKER-STATES.md). */
import { dueAt, isOverdue } from "../motorclaims";
import { instantMs } from "./clock";
import type { Claim, ClaimKind, ClaimState } from "./source";
import type { DeskTargets } from "./targets";

/** send: ours to send. register and second: the insurer's (or the
 * administrator's) turn, timed. ours: it waits for us (papers). other:
 * under way with the insurer or a garage, nothing timed here. done:
 * nothing left to time. */
export type Step = "send" | "register" | "second" | "ours" | "other"
  | "done";

export interface Stage {
  step: Step;
  /** Epoch ms the current timed step began; null when it is not timed. */
  startedAt: number | null;
  /** The state after a dispatch is taken into account. */
  state: ClaimState;
}

/** Nothing left to time: the claim is paid, settled, decided or shut. */
export const DONE: readonly ClaimState[] = [
  "accepted", "paid", "settled", "declined", "authorised", "closed"];

/** Closed for good: no more insurer replies are expected. */
export const CLOSED: readonly ClaimState[] = [
  "paid", "settled", "declined", "authorised", "closed"];

export const isOpen = (c: Claim): boolean => !CLOSED.includes(c.status);

const atOf = (c: Claim, s: ClaimState): number | null => {
  const h = c.history.find((x) => x.status === s);
  return h === undefined ? null : instantMs(h.at);
};

const OURS_MOTOR: readonly ClaimState[] = [
  "started", "documents-needed", "checklist"];
const SEND_MOTOR: readonly ClaimState[] = [
  "submitted", "received", "documents-complete"];

/**
 * The stage of a claim. `dispatchedAt` is the instant the broker pressed
 * Send in this demo: a claim still waiting to be sent then counts as sent
 * from that moment (motor "sent-to-insurer", medical "sent-to-tpa").
 */
export function stageOf(c: Claim, dispatchedAt: string | null): Stage {
  const st = c.status;
  const sentState: ClaimState = c.kind === "motor" ? "sent-to-insurer"
    : "sent-to-tpa";
  const waiting = c.kind === "motor" ? SEND_MOTOR.includes(st)
    : st === "submitted" || st === "received";
  if (waiting) {
    return dispatchedAt === null
      ? { step: "send", startedAt: null, state: st }
      : { step: "register", startedAt: instantMs(dispatchedAt),
        state: sentState };
  }
  if (DONE.includes(st)) return { step: "done", startedAt: null, state: st };
  if (st === sentState) {
    return { step: "register", startedAt: atOf(c, st), state: st };
  }
  if (c.kind !== "motor") {
    return st === "tpa-reviewing"
      ? { step: "second", startedAt: atOf(c, st), state: st }
      : { step: "ours", startedAt: null, state: st };
  }
  if (OURS_MOTOR.includes(st)) {
    return { step: "ours", startedAt: null, state: st };
  }
  if (c.motor?.route === "garage"
    && (st === "registered" || st === "surveyor-inspection")) {
    return { step: "second", startedAt: atOf(c, "registered"), state: st };
  }
  return { step: "other", startedAt: null, state: st };
}

/** The hours the current step is allowed, or null when none is timed. */
export function stepHours(kind: ClaimKind, step: Step,
  t: DeskTargets): number | null {
  if (step === "register") return t.registerHours;
  if (step !== "second") return null;
  return kind === "motor" ? t.repairOrderHours : t.medicalDecisionHours;
}

export interface Timer {
  hours: number;
  /** Epoch ms the target falls due. */
  dueAt: number;
  late: boolean;
}

/** The timer of a claim's current step, or null when it has none. */
export function timerOf(kind: ClaimKind, stage: Stage, t: DeskTargets,
  now: number): Timer | null {
  const hours = stepHours(kind, stage.step, t);
  if (hours === null || stage.startedAt === null) return null;
  return { hours, dueAt: dueAt(stage.startedAt, hours),
    late: isOverdue(stage.startedAt, hours, now) };
}

export type StepWord = "step.send" | "step.register" | "step.ours"
  | "step.done" | "step.other" | "step.repairOrder" | "step.decision"
  | "step.answer";

/** The word of the insurer's step, per claim kind (a key of words.ts). */
export function stepWord(kind: ClaimKind, step: Step): StepWord {
  if (step === "second") {
    return kind === "motor" ? "step.repairOrder"
      : kind === "pre_auth" ? "step.answer" : "step.decision";
  }
  return `step.${step}`;
}

/**
 * Red means: the target has passed and nobody has called the insurer
 * since. Amber means a call was logged after it passed. `called` is the
 * latest call logged for this claim and step (ms), or null.
 */
export type Health = "none" | "ok" | "red" | "called";

export function healthOf(timer: Timer | null, calledAt: number | null,
  now: number): Health {
  if (timer === null) return "none";
  if (!timer.late || now <= timer.dueAt) return "ok";
  return calledAt !== null && calledAt >= timer.dueAt ? "called" : "red";
}

/** "sent-to-insurer" read as words: "Sent to insurer". Kept for logic
 * checks only; the screens show `stateKey` through the words file. */
export const stateWord = (s: ClaimState): string => {
  const t = s.replace(/-/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** The words key of a claim state, so the screens show "Sent to the TPA"
 * and not the raw value. Every state has a key in words.ts. */
export const stateKey = (s: ClaimState): `state.${ClaimState}` =>
  `state.${s}`;
