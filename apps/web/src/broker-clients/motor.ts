import type { BrokerBook, Claim } from "./source";
import type { McCase } from "../broker-motorclaims/state";
import type { BrokerMcSlice } from "../broker-motorclaims/state";
import { caseOf, type ReimbSlice } from "../broker-motorclaims/reimburse/state";
import { reimbState } from "../broker-motorclaims/reimburse/status";
import {
  replacementLeads, tlCaseOf, tlState, type ReplacementLead, type TlSlice,
} from "../broker-motorclaims/total-loss/state";

/**
 * Motor claims as the client page reads them from the motor claims
 * store: the claims started on the claim screens (the data set does not
 * know them) and the stage of a data-set claim once someone moved it
 * there. Pure: slices in, rows out. Words are the shared claim states
 * (docs/briefs/BROKER-STATES.md), as the page's `st.<state>` words.
 */
export interface StoredClaim {
  id: string;
  claimNo: string;
  filedOn: string;
  claimant: string;
  /** A shared claim state, e.g. "in-repair" or "closed". */
  status: State;
  /** The motor claim page of this claim. */
  href: string;
}

export interface MotorSlices extends BrokerMcSlice, TlSlice, ReimbSlice {}

type State = Claim["status"];

const GARAGE_STATE: Record<string, State> = {
  "surveyor-inspection": "surveyor-inspection",
  "repair-order": "repair-order-issued", "parts-ordered": "parts-ordered",
  "in-repair": "in-repair",
  "ready-for-collection": "ready-for-collection",
};

/** The claim's state from what the store holds; `known` is false for a
 * data-set claim nobody has moved on the scenario screens, so the data
 * set's own state stands. */
function stateOf(c: McCase, s: MotorSlices, inBook: boolean)
  : State | null {
  const own = ownStateOf(c, s, inBook);
  // The claims desk sent it and nothing here has taken it further.
  return own === null && c.sent !== undefined ? "sent-to-insurer" : own;
}

function ownStateOf(c: McCase, s: MotorSlices, inBook: boolean)
  : State | null {
  if (c.route === null) {
    return inBook ? null : c.submittedOn === null ? "started"
      : "submitted";
  }
  if (c.route === "garage") {
    if (c.closed !== null) return "closed";
    return c.milestone === null ? (inBook ? null : "submitted")
      : GARAGE_STATE[c.milestone] ?? null;
  }
  if (c.route === "reimbursement") {
    return inBook && s.brokerReimb[c.id] === undefined ? null
      : reimbState(caseOf(s, c.id));
  }
  return inBook && s.brokerTotalLoss[c.id] === undefined ? null
    : tlState(tlCaseOf(s, c.id));
}

export interface StoredClaims {
  /** Claims only the store knows, newest first. */
  added: StoredClaim[];
  /** A data-set claim's state where the store knows better. */
  moved: Record<string, State>;
}

/** The store's claims of the client's household or company (`scope`
 * holds its client ids). */
export function storedClaims(book: BrokerBook, scope: ReadonlySet<string>,
  s: MotorSlices): StoredClaims {
  const known = new Set(book.claims.map((x) => x.id));
  const added: StoredClaim[] = [];
  const moved: Record<string, State> = {};
  for (const c of Object.values(s.brokerMc.cases)) {
    const policy = book.policies.find((p) => p.id === c.policyId);
    if (policy === undefined || !scope.has(policy.clientId)) continue;
    const inBook = known.has(c.id);
    const status = stateOf(c, s, inBook);
    if (status === null) continue;
    if (inBook) { moved[c.id] = status; continue; }
    added.push({ id: c.id, claimNo: c.claimNo, status,
      filedOn: c.submittedOn ?? book.today,
      claimant: book.clients.find((x) => x.id === policy.clientId)?.name
        ?? "", href: `#/broker-motorclaims/claims/${c.id}` });
  }
  added.sort((a, b) => b.filedOn.localeCompare(a.filedOn)
    || b.claimNo.localeCompare(a.claimNo));
  return { added, moved };
}

/** The claims with the motor store's state written in, for a page that
 * reads claims whole (the client app): a claim someone moved on the
 * claim screens, or the claims desk sent, reads its new state. Claims
 * the store does not know are the very same objects. */
export function claimsWithMotor(book: BrokerBook, s: MotorSlices)
  : Claim[] {
  const { moved } = storedClaims(book,
    new Set(book.clients.map((x) => x.id)), s);
  return book.claims.map((c) => {
    const to = moved[c.id];
    return to === undefined || to === c.status ? c
      : { ...c, status: to };
  });
}

/** Replacement vehicle leads that settled total losses of this client
 * created. */
export const leadsOf = (s: TlSlice, scope: ReadonlySet<string>)
  : ReplacementLead[] => replacementLeads(s).filter((l) =>
  scope.has(l.clientId));
