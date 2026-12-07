import type { Role } from "../../demo/state";
import type { DocKey } from "../../motorclaims";

/**
 * Cash reimbursement (scenario B) state: one case per motor claim, in
 * one slice of the demo store. Append-only in spirit: every step names
 * who, their role and the demo's date, and the submission has an undo.
 * Nothing is sent anywhere: the claims desk is simulated.
 */
export interface ReimbStamp {
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
}

export interface ReimbSubmission extends ReimbStamp {
  /** Tracking reference of the packet, e.g. "PKT-0001-01". */
  ref: string;
}

/** What the insurer's desk answered (simulated): its own step, with
 * its own date, never merged into the request. */
export type ReimbReply = "insurer-reviewing" | "paid" | "declined";

export interface ReimbAnswer extends ReimbStamp {
  state: ReimbReply;
}

export interface ReimbCase {
  /** Did the insurer agree before the repair? Null: not asked yet. */
  agreement: boolean | null;
  docs: Readonly<Partial<Record<DocKey, boolean>>>;
  submitted: ReimbSubmission | null;
  /** The insurer's answer to the packet, or null while none came. */
  reply: ReimbAnswer | null;
  /** Packets sent so far, undone ones included (for the reference). */
  sends: number;
}

export interface ReimbSlice {
  brokerReimb: Readonly<Record<string, ReimbCase>>;
}

export type ReimbAction =
  | { type: "broker-reimb-seed"; claimId: string; case: ReimbCase }
  | { type: "broker-reimb-agreement"; claimId: string; value: boolean;
    stamp: ReimbStamp }
  | { type: "broker-reimb-doc"; claimId: string; key: DocKey;
    present: boolean; stamp: ReimbStamp }
  | { type: "broker-reimb-submit"; claimId: string;
    submission: ReimbSubmission }
  | { type: "broker-reimb-reply"; claimId: string; answer: ReimbAnswer }
  | { type: "broker-reimb-unsubmit"; claimId: string; stamp: ReimbStamp };

export const REIMB_INITIAL: ReimbSlice = { brokerReimb: {} };

export const EMPTY_CASE: ReimbCase = { agreement: null, docs: {},
  submitted: null, reply: null, sends: 0 };

/** The case of a claim (empty when nothing was done yet). */
export const caseOf = (s: ReimbSlice, claimId: string): ReimbCase =>
  s.brokerReimb[claimId] ?? EMPTY_CASE;

/** The next tracking reference of a claim: PKT-<claim number>-<n>. */
export const packetRef = (claimNo: string, sends: number): string =>
  `PKT-${claimNo.replace(/^CLM-\d{4}-/, "")}-${String(sends + 1)
    .padStart(2, "0")}`;

const put = (s: ReimbSlice, id: string, c: ReimbCase): ReimbSlice =>
  ({ ...s, brokerReimb: { ...s.brokerReimb, [id]: c } });

/** Pure reducer. A submission that is already in, or one that is not
 * complete, changes nothing (the screen also blocks it). */
export function reduceReimb<S extends ReimbSlice>(s: S, a: ReimbAction): S {
  const cur = caseOf(s, a.claimId);
  switch (a.type) {
    case "broker-reimb-seed":
      return a.claimId in s.brokerReimb ? s
        : { ...s, ...put(s, a.claimId, a.case) };
    case "broker-reimb-agreement":
      return { ...s, ...put(s, a.claimId, { ...cur,
        agreement: a.value }) };
    case "broker-reimb-doc":
      return { ...s, ...put(s, a.claimId, { ...cur,
        docs: { ...cur.docs, [a.key]: a.present } }) };
    case "broker-reimb-submit":
      if (cur.submitted !== null) return s;
      return { ...s, ...put(s, a.claimId, { ...cur,
        submitted: a.submission, sends: cur.sends + 1 }) };
    case "broker-reimb-reply":
      if (cur.submitted === null) return s;
      return { ...s, ...put(s, a.claimId, { ...cur, reply: a.answer }) };
    case "broker-reimb-unsubmit":
      if (cur.submitted === null) return s;
      return { ...s, ...put(s, a.claimId, { ...cur, submitted: null,
        reply: null }) };
  }
}
