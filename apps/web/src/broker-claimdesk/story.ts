import { fils } from "@payroll/engine";
import type { BrokerBook, Claim } from "./source";

/**
 * Motor claims started and submitted in the demo story (a client in
 * the app, or a handler on the intake) as claims of the desk: the same
 * claim, seen from the desk. Narrowed to the few fields it reads so the
 * desk never reaches into the motor claims store. A draft (not yet
 * submitted) is not a claim of the desk, and a claim whose policy is
 * not in the book is left out rather than guessed.
 */
export interface StoryCase {
  id: string;
  claimNo: string;
  policyId: string;
  submittedOn: string | null;
  account?: { on: string } | undefined;
}

export function storyClaims(book: BrokerBook,
  cases: Readonly<Record<string, StoryCase>>): Claim[] {
  const out: Claim[] = [];
  for (const c of Object.values(cases)) {
    const on = c.submittedOn;
    const pol = book.policies.find((p) => p.id === c.policyId);
    if (on === null || pol === undefined) continue;
    if (book.claims.some((x) => x.id === c.id)) continue;
    out.push({ id: c.id, claimNo: c.claimNo, kind: "motor",
      policyId: pol.id, clientId: pol.clientId,
      claimantName: book.clients.find((x) => x.id === pol.clientId)?.name
        ?? "", insurerId: pol.insurerId, incidentOn: c.account?.on ?? on,
      filedOn: on, claimedFils: fils(0n), status: "submitted",
      history: [{ status: "submitted", at: `${on}T09:00`, by: "client",
        note: "Submitted from the client app." }],
      followUps: [], handler: "AH-01", summary: "Motor accident" });
  }
  return out;
}

/** A medical claim sent from the client app (broker-portal's story). */
export interface StoryMedical {
  id: string;
  claimNo: string;
  policyId: string;
  person: string;
  amountFils: bigint;
  treatedOn: string;
  filedOn: string;
}

/** Those claims as claims of the desk and the medical claims list:
 * `submitted`, with the insurer's administrator found from the
 * insurer's other medical claims. Only the policies of the book. */
export function storyMedicalClaims(book: BrokerBook,
  list: readonly StoryMedical[]): Claim[] {
  const out: Claim[] = [];
  for (const m of list) {
    const pol = book.policies.find((p) => p.id === m.policyId);
    if (pol === undefined || book.claims.some((x) => x.id === m.id)) {
      continue;
    }
    const tpaId = book.claims.find((x) => x.insurerId === pol.insurerId
      && x.tpaId !== undefined)?.tpaId;
    out.push({ id: m.id, claimNo: m.claimNo, kind: "medical_reimbursement",
      policyId: pol.id, clientId: pol.clientId, claimantName: m.person,
      insurerId: pol.insurerId, ...(tpaId === undefined ? {} : { tpaId }),
      incidentOn: m.treatedOn, filedOn: m.filedOn,
      claimedFils: fils(m.amountFils), status: "submitted",
      history: [{ status: "submitted", at: `${m.filedOn}T09:00`,
        by: "client", note: "Submitted from the client app." }],
      followUps: [], handler: "AH-01",
      summary: "Medical reimbursement" });
  }
  return out;
}
