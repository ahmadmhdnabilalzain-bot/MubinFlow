import type { Role } from "../demo/state";
import type { ClaimState } from "./source";
import type { DeskTargets, TargetKey } from "./targets";

/**
 * The claims desk's story (broker module `broker-claimdesk`): what the
 * broker has sent to an insurer, followed up, called about and filed.
 * Plain data, append only like the other slices: each entry names who
 * and the demo's instant. Everything here is SIMULATED: nothing leaves
 * the product.
 */
export interface DeskStamp {
  by: string;
  role: Role;
  /** "YYYY-MM-DDTHH:MM", the demo's clock. */
  at: string;
}

export interface Dispatch extends DeskStamp {
  claimId: string;
  to: string;
  subject: string;
  /** Labels of what was attached. */
  attached: string[];
  /** Labels of what was missing when it was sent. */
  missing: string[];
}

export type FollowStep = "register" | "second";

export interface FollowUp extends DeskStamp {
  id: number;
  claimId: string;
  step: FollowStep;
  to: string;
  text: string;
}

export interface CallNote extends DeskStamp {
  id: number;
  claimId: string;
  step: FollowStep;
  note: string;
}

export interface Filed extends DeskStamp {
  claimId: string;
}

export interface TargetEdit extends DeskStamp {
  id: number;
  insurerId: string;
  key: TargetKey;
  value: number;
  what: string;
  undone: boolean;
}

/** The status a send gave a claim, written for the claim's own pages
 * (motor list, medical list) to read; see sent.ts. */
export interface SentStatus extends DeskStamp {
  status: ClaimState;
}

export interface DeskSlice {
  /** Claim id to the one dispatch to the insurer's claims desk. */
  bcdDispatches: Record<string, Dispatch>;
  /** Claim id to the status its dispatch gave it (sent-to-insurer or
   * sent-to-tpa). Written and taken back with the dispatch. */
  bcdSent: Record<string, SentStatus>;
  bcdFollowUps: FollowUp[];
  bcdCalls: CallNote[];
  /** Inbox message id to the claim it was filed on by hand. */
  bcdFiled: Record<string, Filed>;
  /** Insurer id to its saved target changes. */
  bcdTargets: Record<string, Partial<DeskTargets>>;
  bcdTargetLog: TargetEdit[];
  bcdNext: number;
}

export type DeskAction =
  | { type: "broker-claimdesk-dispatch"; dispatch: Dispatch;
    /** The status the claim takes (its own words, BROKER-STATES). */
    status?: ClaimState }
  | { type: "broker-claimdesk-undispatch"; claimId: string }
  | { type: "broker-claimdesk-followup";
    followUp: Omit<FollowUp, "id"> }
  | { type: "broker-claimdesk-call"; call: Omit<CallNote, "id"> }
  | { type: "broker-claimdesk-file"; messageId: string; filed: Filed }
  | { type: "broker-claimdesk-unfile"; messageId: string }
  | { type: "broker-claimdesk-target";
    edit: Omit<TargetEdit, "id" | "undone"> }
  | { type: "broker-claimdesk-target-undo"; id: number };

export const DESK_INITIAL: DeskSlice = {
  bcdDispatches: {}, bcdSent: {}, bcdFollowUps: [], bcdCalls: [], bcdFiled: {},
  bcdTargets: {}, bcdTargetLog: [], bcdNext: 1 };

/** The targets as the live edits leave them (an undone edit steps the
 * value back to what it was before it). */
function replay(log: readonly TargetEdit[]): Record<string,
  Partial<DeskTargets>> {
  const out: Record<string, Partial<DeskTargets>> = {};
  // The log is newest first; apply oldest first.
  for (const e of [...log].reverse()) {
    if (e.undone) continue;
    out[e.insurerId] = { ...(out[e.insurerId] ?? {}), [e.key]: e.value };
  }
  return out;
}

export function reduceDesk<S extends DeskSlice>(s: S, a: DeskAction): S {
  switch (a.type) {
    case "broker-claimdesk-dispatch":
      return s.bcdDispatches[a.dispatch.claimId] !== undefined ? s
        : { ...s, bcdDispatches: { ...s.bcdDispatches,
          [a.dispatch.claimId]: a.dispatch },
        bcdSent: a.status === undefined ? s.bcdSent
          : { ...s.bcdSent, [a.dispatch.claimId]: {
            by: a.dispatch.by, role: a.dispatch.role, at: a.dispatch.at,
            status: a.status } } };
    case "broker-claimdesk-undispatch": {
      const { [a.claimId]: _gone, ...rest } = s.bcdDispatches;
      const { [a.claimId]: _was, ...sent } = s.bcdSent;
      return { ...s, bcdDispatches: rest, bcdSent: sent };
    }
    case "broker-claimdesk-followup":
      return { ...s, bcdNext: s.bcdNext + 1, bcdFollowUps: [
        ...s.bcdFollowUps, { ...a.followUp, id: s.bcdNext }] };
    case "broker-claimdesk-call":
      return { ...s, bcdNext: s.bcdNext + 1, bcdCalls: [
        ...s.bcdCalls, { ...a.call, id: s.bcdNext }] };
    case "broker-claimdesk-file":
      return s.bcdFiled[a.messageId] !== undefined ? s
        : { ...s, bcdFiled: { ...s.bcdFiled, [a.messageId]: a.filed } };
    case "broker-claimdesk-unfile": {
      const { [a.messageId]: _gone, ...rest } = s.bcdFiled;
      return { ...s, bcdFiled: rest };
    }
    case "broker-claimdesk-target": {
      const log = [{ ...a.edit, id: s.bcdNext, undone: false },
        ...s.bcdTargetLog];
      return { ...s, bcdNext: s.bcdNext + 1, bcdTargetLog: log,
        bcdTargets: replay(log) };
    }
    case "broker-claimdesk-target-undo": {
      const log = s.bcdTargetLog.map((e) => e.id === a.id
        ? { ...e, undone: true } : e);
      return { ...s, bcdTargetLog: log, bcdTargets: replay(log) };
    }
  }
}
