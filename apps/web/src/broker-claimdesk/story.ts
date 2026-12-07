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
