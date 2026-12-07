import type { Role } from "../demo/state";
import type {
  Claim, ClaimKind, MedicalClaimState,
} from "./source";

/**
 * The medical claim story (broker edition): every step the broker's
 * staff record on a medical claim or pre-authorisation, in one slice of
 * the demo store. It is the ONE source of a medical claim's status: the
 * claims list, the claim page, the claims desk and the client app all
 * read the data set's claim through `withSteps`. Append only: each step
 * names who, their role and the demo's instant. The administrator (TPA)
 * is a simulated outside system: its answer is its own step.
 */
export type MedStatus = MedicalClaimState;

export interface MedStep {
  /** The state the claim moved from (guards a double press). */
  from: MedStatus;
  status: MedStatus;
  by: string;
  role: Role;
  /** "YYYY-MM-DDTHH:MM", the demo clock. */
  at: string;
  note: string;
}

export interface MedSlice {
  brokerMedical: Readonly<Record<string, readonly MedStep[]>>;
}

export type MedAction =
  | { type: "broker-medical-step"; claimId: string; step: MedStep;
    /** Takes the step back: removes the claim's last step if it is
     * this one (the claims desk's undo of a send). */
    undo?: true };

export const MED_INITIAL: MedSlice = { brokerMedical: {} };

/** Who acts next on a claim in a state. "administrator" is the simulated
 * outside system, not a seat. */
export type Actor = "handler" | "administrator" | "nobody";

export interface Move {
  to: MedStatus;
  /** "ours": the handler's own step. "answer": the administrator's
   * reply, recorded as its own step. */
  kind: "ours" | "answer";
}

/** The moves out of a state (BROKER-STATES, "Medical claim and
 * pre-approval"). "More information needed" goes back to the handler,
 * who sends the papers on again; the history keeps every step. */
export function movesFrom(status: MedStatus, kind: ClaimKind): Move[] {
  const outcome: MedStatus = kind === "pre_auth" ? "authorised" : "paid";
  switch (status) {
    case "submitted": return [{ to: "received", kind: "ours" }];
    case "received": return [{ to: "sent-to-tpa", kind: "ours" }];
    case "sent-to-tpa": return [
      { to: "tpa-reviewing", kind: "answer" },
      { to: "accepted", kind: "answer" },
      { to: "declined", kind: "answer" },
      { to: "more-information-needed", kind: "answer" }];
    case "tpa-reviewing": return [
      { to: "accepted", kind: "answer" },
      { to: "declined", kind: "answer" },
      { to: "more-information-needed", kind: "answer" }];
    case "more-information-needed":
      return [{ to: "sent-to-tpa", kind: "ours" }];
    case "accepted": return [{ to: outcome, kind: "answer" }];
    case "paid": case "authorised": case "declined":
      return [{ to: "closed", kind: "ours" }];
    case "closed": return [];
  }
}

/** The statuses that are the administrator's own reply. */
export const ANSWERS: readonly MedStatus[] = [
  "tpa-reviewing", "accepted", "declined", "more-information-needed",
  "paid", "authorised"];

export function actorOf(status: MedStatus): Actor {
  switch (status) {
    case "sent-to-tpa": case "tpa-reviewing": case "accepted":
      return "administrator";
    case "closed": return "nobody";
    default: return "handler";
  }
}

const SLOT_OF_ROLE: Partial<Record<Role, "PB-01" | "SM-01">> = {
  gm: "PB-01", manager: "SM-01" };

/** The claim as the story leaves it: the status of the last step, the
 * steps added to its history, the amount settled once paid or
 * authorised. A claim with no steps comes back as it is. */
export function withSteps(c: Claim, steps: readonly MedStep[] | undefined)
  : Claim {
  if (steps === undefined || steps.length === 0) return c;
  const last = steps[steps.length - 1]!;
  const done = last.status === "paid" || last.status === "authorised";
  return { ...c, status: last.status,
    ...(done && c.settledFils === undefined
      ? { settledFils: c.claimedFils } : {}),
    history: [...c.history, ...steps.map((s) => ({
      status: s.status, at: s.at, note: s.note,
      by: ANSWERS.includes(s.status) ? "tpa" as const
        : SLOT_OF_ROLE[s.role] ?? c.handler }))] };
}

/** The claim list through the story, by claim id. */
export function claimsWithSteps(claims: readonly Claim[],
  story: Partial<Pick<MedSlice, "brokerMedical">>): Claim[] {
  const steps = story.brokerMedical;
  if (steps === undefined) return [...claims];
  return claims.map((c) => c.kind === "motor" ? c
    : withSteps(c, steps[c.id]));
}

export function reduceMed<S extends MedSlice>(s: S, a: MedAction): S {
  const cur = s.brokerMedical[a.claimId] ?? [];
  const last = cur[cur.length - 1];
  if (a.undo === true) {
    if (last === undefined || last.status !== a.step.status
      || last.at !== a.step.at) return s;
    const { [a.claimId]: _all, ...others } = s.brokerMedical;
    return { ...s, brokerMedical: cur.length === 1 ? others
      : { ...others, [a.claimId]: cur.slice(0, -1) } };
  }
  if (last !== undefined && last.status !== a.step.from) return s;
  return { ...s, brokerMedical: { ...s.brokerMedical,
    [a.claimId]: [...cur, a.step] } };
}
