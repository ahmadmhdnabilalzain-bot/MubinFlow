/* Where a claim stands with the insurer, and whether its follow-up
   target has passed. Pure: the clock comes in as milliseconds. Motor
   timers use the motor claims logic (W13c); medical claims reuse the
   same functions (dueAt, isOverdue) with their own step words. */
import type { Claim, ClaimKind, ClaimStatus }
  from "@payroll/demo-data/broker/types";
import { dueAt, isOverdue } from "../motorclaims";
import { instantMs } from "./clock";
import type { DeskTargets } from "./targets";

/** send: ours to send. register and second: the insurer's turn.
 * ours: the insurer waits for us (papers). done: nothing left to time. */
export type Step = "send" | "register" | "second" | "ours" | "done";

export interface Stage {
  step: Step;
  /** Epoch ms the current step began; null for ours/done/send. */
  startedAt: number | null;
  /** The status after a dispatch is taken into account. */
  status: ClaimStatus;
}

export const DONE: readonly ClaimStatus[] = [
  "accepted", "settled", "declined", "authorised", "closed"];

/** Claims still open for matching an insurer's reply. */
export const CLOSED: readonly ClaimStatus[] = [
  "settled", "declined", "authorised", "closed"];

export const isOpen = (c: Claim): boolean => !CLOSED.includes(c.status);

const atOf = (c: Claim, s: ClaimStatus): string | undefined =>
  c.history.find((h) => h.status === s)?.at;

/**
 * The stage of a claim. `dispatchedAt` is the instant the broker pressed
 * Send in this demo (a claim still at "reported" or "documents_pending"
 * then counts as submitted from that moment).
 */
export function stageOf(c: Claim, dispatchedAt: string | null): Stage {
  const last = c.history[c.history.length - 1];
  if (DONE.includes(c.status)) {
    return { step: "done", startedAt: null, status: c.status };
  }
  if (c.status === "reported" || c.status === "documents_pending") {
    const sent = atOf(c, "submitted");
    if (sent !== undefined && c.status === "documents_pending") {
      return { step: "ours", startedAt: null, status: c.status };
    }
    if (dispatchedAt !== null) {
      return { step: "register", startedAt: instantMs(dispatchedAt),
        status: "submitted" };
    }
    return { step: "send", startedAt: null, status: c.status };
  }
  if (c.status === "info_requested") {
    return { step: "ours", startedAt: null, status: c.status };
  }
  if (c.status === "submitted") {
    const at = dispatchedAt ?? atOf(c, "submitted") ?? last?.at;
    return { step: "register", startedAt: at === undefined ? null
      : instantMs(at), status: c.status };
  }
  const at = atOf(c, "in_review") ?? last?.at;
  return { step: "second", startedAt: at === undefined ? null
    : instantMs(at), status: c.status };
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
  | "step.done" | "step.repairOrder" | "step.decision" | "step.answer";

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
