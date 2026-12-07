/* The desk's rows: every motor and medical claim from the data set,
   with where it stands with the insurer, its timer and its health.
   Medical claims are read through one selector, `deskClaims`, so a
   medical claims module can replace it without touching the screens. */
import type { Fils } from "@payroll/engine";
import type {
  BrokerBook, Claim, ClaimKind, Insurer, Policy,
} from "./source";
import { instantMs } from "./clock";
import { recipientOf } from "./dispatch";
import {
  healthOf, stageOf, timerOf, type Health, type Stage, type Timer,
} from "./stage";
import type { DeskSlice, FollowStep } from "./state";
import { targetsFor, type DeskTargets } from "./targets";

export interface DeskRow {
  claim: Claim;
  policy: Policy;
  insurer: Insurer;
  clientName: string;
  /** The desk it is sent to (insurer, or the administrator). */
  deskName: string;
  stage: Stage;
  targets: DeskTargets;
  timer: Timer | null;
  health: Health;
  /** Follow-up already sent for the current step. */
  followedUp: boolean;
  /** Latest call logged for the current step (ms), or null. */
  calledAt: number | null;
  claimed: Fils;
}

/** All claims the desk handles: motor and medical, in claim order. */
export const deskClaims = (book: BrokerBook): readonly Claim[] =>
  [...book.claims].sort((a, b) => a.claimNo.localeCompare(b.claimNo));

const stepKey = (s: Stage): FollowStep | null =>
  s.step === "register" ? "register" : s.step === "second" ? "second"
    : null;

export function rowOf(book: BrokerBook, c: Claim,
  story: Pick<DeskSlice, "bcdDispatches" | "bcdFollowUps" | "bcdCalls"
    | "bcdTargets">, now: number): DeskRow {
  const policy = book.policies.find((p) => p.id === c.policyId)!;
  const insurer = book.insurers.find((i) => i.id === c.insurerId)!;
  const client = book.clients.find((x) => x.id === c.clientId)!;
  const dispatchedAt = story.bcdDispatches[c.id]?.at ?? null;
  const stage = stageOf(c, dispatchedAt);
  const targets = targetsFor(c.insurerId, story.bcdTargets,
    book.claimSettings);
  const timer = timerOf(c.kind, stage, targets, now);
  const key = stepKey(stage);
  const calls = key === null ? [] : story.bcdCalls.filter((n) =>
    n.claimId === c.id && n.step === key);
  const calledAt = calls.length === 0 ? null
    : Math.max(...calls.map((n) => instantMs(n.at)));
  const followedUp = key !== null && story.bcdFollowUps.some((f) =>
    f.claimId === c.id && f.step === key);
  return { claim: c, policy, insurer, clientName: client.name,
    deskName: recipientOf(book, c, insurer).name, stage, targets, timer,
    health: healthOf(timer, calledAt, now), followedUp, calledAt,
    claimed: c.claimedFils };
}

export const rowsOf = (book: BrokerBook, story: Parameters<
  typeof rowOf>[2], now: number): DeskRow[] => deskClaims(book)
  .map((c) => rowOf(book, c, story, now));

export interface Counts {
  open: number;
  toSend: number;
  waiting: number;
  red: number;
  /** Follow-ups due that have not gone out yet. */
  followUpsDue: number;
}

export function countsOf(rows: readonly DeskRow[]): Counts {
  const live = rows.filter((r) => r.stage.step !== "done");
  return { open: live.length,
    toSend: live.filter((r) => r.stage.step === "send").length,
    waiting: live.filter((r) => r.stage.step === "register"
      || r.stage.step === "second" || r.stage.step === "other").length,
    red: rows.filter((r) => r.health === "red").length,
    followUpsDue: rows.filter((r) => r.timer?.late === true
      && !r.followedUp).length };
}

export const KINDS: readonly ClaimKind[] = [
  "motor", "medical_reimbursement", "pre_auth"];

/** Who a claim waits for (BROKER-STATES handoffs). Internal: a client
 * never sees timers, red flags or this. */
export type Waiting = "us" | "insurer" | "tpa" | "garage" | "none";

const GARAGE: readonly string[] = ["repair-order-issued", "parts-ordered",
  "in-repair", "ready-for-collection"];

export function waitingFor(r: DeskRow): Waiting {
  const { step, state } = r.stage;
  if (step === "done") return "none";
  if (step === "send" || step === "ours") return "us";
  if (r.claim.kind !== "motor") return "tpa";
  return GARAGE.includes(state) ? "garage" : "insurer";
}
