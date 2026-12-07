import type { Fils } from "@payroll/engine";
import type { DemoState } from "../demo/state";
import type { PortalAction } from "./actions";

/**
 * What the client did in the app (W15b): one append-only log in the
 * demo store, one line per action, kept so the audit trail and the
 * broker's staff pages can read it. Nothing is sent anywhere and no
 * amount is stored here: the audit entry says what happened, not how
 * much.
 */
export interface PortalEvent {
  /** Which action, e.g. "portal-pay". */
  type: PortalAction["type"];
  /** The record it is about (policy, invoice or document id; "" when
   * it is about none, such as a message). */
  ref: string;
}

/** A medical claim the client sent from the app (Demo). Kept whole so
 * the client's list, the medical claims list and the claims desk all
 * read the same claim, in state `submitted`. */
export interface AppMedicalClaim {
  id: string;
  claimNo: string;
  policyId: string;
  person: string;
  amountFils: Fils;
  treatedOn: string;
  filedOn: string;
}

export interface BrokerPortalSlice {
  brokerPortalLog: readonly PortalEvent[];
  brokerPortalClaims: readonly AppMedicalClaim[];
}

export const BROKER_PORTAL_INITIAL: BrokerPortalSlice = {
  brokerPortalLog: [],
  brokerPortalClaims: [],
};

export type BrokerPortalAction = PortalAction;

const refOf = (a: PortalAction): string => {
  switch (a.type) {
    case "portal-claim-start": return a.policyId;
    case "portal-pay-link-open":
    case "portal-pay": return a.invoiceId;
    case "portal-document-download": return a.documentId;
    case "portal-message-send": return "";
  }
};

export function reduceBrokerPortal(s: DemoState, a: BrokerPortalAction)
  : DemoState {
  const log = [...s.brokerPortalLog, { type: a.type, ref: refOf(a) }];
  if (a.type !== "portal-claim-start") return { ...s, brokerPortalLog: log };
  const n = s.brokerPortalClaims.length + 1;
  return { ...s, brokerPortalLog: log, brokerPortalClaims: [
    ...s.brokerPortalClaims, { id: `app-med-${n}`,
      claimNo: `CLM-APP-${String(n).padStart(4, "0")}`,
      policyId: a.policyId, person: a.person, amountFils: a.amountFils,
      treatedOn: a.treatedOn, filedOn: a.filedOn }] };
}
