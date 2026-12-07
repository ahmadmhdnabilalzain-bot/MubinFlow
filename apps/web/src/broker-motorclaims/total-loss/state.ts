import type { Fils } from "@payroll/engine";
import type { Role } from "../../demo/state";
import type { DocKey } from "../../motorclaims";

/**
 * Total loss (scenario C) state: one case per motor claim, in one slice
 * of the demo store. The settlement carries the money worked out at
 * that moment (so a later change of the data cannot rewrite it) and the
 * high priority replacement lead the broker follows up. Nothing is
 * paid here: payout and refund are recorded as decided.
 */
export interface TlStamp {
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
}

export type RefundChoice = "refund" | "transfer";

/** The lead W3 (pipeline) or W10 (cross-sell) may list: kept here
 * because only W3 may change the CRM seed. */
export interface ReplacementLead {
  id: string;
  clientId: string;
  /** The vehicle that was lost, e.g. "Ford Ranger AD W 8958". */
  vehicle: string;
  priority: "high";
  createdOn: string;
  sourceClaimId: string;
}

export interface TlSettlement extends TlStamp {
  payout: Fils;
  unusedPremium: Fils;
  refund: RefundChoice;
  lead: ReplacementLead;
}

/** The states of a total loss, named as in the shared broker vocabulary
 * (docs/briefs/BROKER-STATES.md, "Motor claim"). */
export type TlState = "valuation" | "checklist" | "settled" | "closed";

export interface TlCase {
  /** Null: not asked yet. */
  financed: boolean | null;
  docs: Readonly<Partial<Record<DocKey, boolean>>>;
  refund: RefundChoice;
  settled: TlSettlement | null;
  /** The handler closed the claim after settling it. */
  closed: TlStamp | null;
}

export interface TlSlice {
  brokerTotalLoss: Readonly<Record<string, TlCase>>;
}

export type TlAction =
  | { type: "broker-tl-seed"; claimId: string; case: TlCase }
  | { type: "broker-tl-financed"; claimId: string; value: boolean;
    stamp: TlStamp }
  | { type: "broker-tl-doc"; claimId: string; key: DocKey;
    present: boolean; stamp: TlStamp }
  | { type: "broker-tl-refund"; claimId: string; value: RefundChoice;
    stamp: TlStamp }
  | { type: "broker-tl-settle"; claimId: string;
    settlement: TlSettlement }
  | { type: "broker-tl-close"; claimId: string; stamp: TlStamp }
  | { type: "broker-tl-unsettle"; claimId: string; stamp: TlStamp };

export const TL_INITIAL: TlSlice = { brokerTotalLoss: {} };

export const EMPTY_TL: TlCase = { financed: null, docs: {},
  refund: "refund", settled: null, closed: null };

export const tlCaseOf = (s: TlSlice, claimId: string): TlCase =>
  s.brokerTotalLoss[claimId] ?? EMPTY_TL;

/** Valuation until something is recorded, then the checklist, then
 * settled, then closed. Never "done" before the handler closes it. */
export function tlState(c: TlCase): TlState {
  if (c.closed !== null) return "closed";
  if (c.settled !== null) return "settled";
  const touched = c.financed !== null
    || Object.values(c.docs).some((v) => v === true);
  return touched ? "checklist" : "valuation";
}

/** Every lead the settled total losses created, oldest claim first. */
export const replacementLeads = (s: TlSlice): ReplacementLead[] =>
  Object.keys(s.brokerTotalLoss).sort().flatMap((id) => {
    const c = s.brokerTotalLoss[id]!;
    return c.settled === null ? [] : [c.settled.lead];
  });

const put = (s: TlSlice, id: string, c: TlCase): TlSlice =>
  ({ ...s, brokerTotalLoss: { ...s.brokerTotalLoss, [id]: c } });

/** Pure reducer. A settled case cannot be edited until it is taken
 * back; settling twice changes nothing. */
export function reduceTl<S extends TlSlice>(s: S, a: TlAction): S {
  if (a.type === "broker-tl-seed") {
    return a.claimId in s.brokerTotalLoss ? s
      : { ...s, ...put(s, a.claimId, a.case) };
  }
  const cur = tlCaseOf(s, a.claimId);
  const locked = cur.settled !== null && a.type !== "broker-tl-unsettle"
    && a.type !== "broker-tl-close";
  if (locked) return s;
  switch (a.type) {
    case "broker-tl-financed":
      return { ...s, ...put(s, a.claimId, { ...cur,
        financed: a.value }) };
    case "broker-tl-doc":
      return { ...s, ...put(s, a.claimId, { ...cur,
        docs: { ...cur.docs, [a.key]: a.present } }) };
    case "broker-tl-refund":
      return { ...s, ...put(s, a.claimId, { ...cur,
        refund: a.value }) };
    case "broker-tl-settle":
      return { ...s, ...put(s, a.claimId, { ...cur,
        settled: a.settlement }) };
    case "broker-tl-close":
      if (cur.settled === null || cur.closed !== null) return s;
      return { ...s, ...put(s, a.claimId, { ...cur,
        closed: a.stamp }) };
    case "broker-tl-unsettle":
      if (cur.settled === null || cur.closed !== null) return s;
      return { ...s, ...put(s, a.claimId, { ...cur, settled: null }) };
  }
}
