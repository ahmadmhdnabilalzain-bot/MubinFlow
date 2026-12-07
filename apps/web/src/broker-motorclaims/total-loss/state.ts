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

export interface TlCase {
  /** Null: not asked yet. */
  financed: boolean | null;
  docs: Readonly<Partial<Record<DocKey, boolean>>>;
  refund: RefundChoice;
  settled: TlSettlement | null;
}

export interface TlSlice {
  brokerTotalLoss: Readonly<Record<string, TlCase>>;
}

export type TlAction =
  | { type: "broker-tl-financed"; claimId: string; value: boolean;
    stamp: TlStamp }
  | { type: "broker-tl-doc"; claimId: string; key: DocKey;
    present: boolean; stamp: TlStamp }
  | { type: "broker-tl-refund"; claimId: string; value: RefundChoice;
    stamp: TlStamp }
  | { type: "broker-tl-settle"; claimId: string;
    settlement: TlSettlement }
  | { type: "broker-tl-unsettle"; claimId: string; stamp: TlStamp };

export const TL_INITIAL: TlSlice = { brokerTotalLoss: {} };

export const EMPTY_TL: TlCase = { financed: null, docs: {},
  refund: "refund", settled: null };

export const tlCaseOf = (s: TlSlice, claimId: string): TlCase =>
  s.brokerTotalLoss[claimId] ?? EMPTY_TL;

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
  const cur = tlCaseOf(s, a.claimId);
  const locked = cur.settled !== null && a.type !== "broker-tl-unsettle";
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
    case "broker-tl-unsettle":
      if (cur.settled === null) return s;
      return { ...s, ...put(s, a.claimId, { ...cur, settled: null }) };
  }
}
