import { fils, type Fils } from "@payroll/engine";
import { censusOf, totalsOf } from "./census";
import { vatOf } from "./endorse";
import { companyOf } from "./source";
import { BROKER_GM_INITIAL, type BrokerGmSlice } from "./state";

/**
 * The yearly premium of a company's group medical policy, as ONE
 * figure both sides read: the staff Group medical page (net of VAT)
 * and the company's own pages (with 5% VAT). It is the policy's own
 * premium in the data set, moved only by what the changes made in
 * this session add or take off the census (so with no change it is
 * exactly the policy's premium, and so the invoice). The per-member
 * prices on the census are rates by age band; their sum is not the
 * policy premium, so it is never shown as one. Whole fils, pure.
 */
export interface PolicyPremium {
  netFils: Fils;
  vatFils: Fils;
  totalFils: Fils;
}

export function policyPremium(companyId: string, s: BrokerGmSlice,
  today: string): PolicyPremium | null {
  const c = companyOf(companyId);
  if (c === null) return null;
  const was = totalsOf(censusOf(companyId, BROKER_GM_INITIAL), today);
  const now = totalsOf(censusOf(companyId, s), today);
  const net = fils(c.policy.premiumFils + now.annualFils - was.annualFils);
  const vat = vatOf(net);
  return { netFils: net, vatFils: vat, totalFils: fils(net + vat) };
}
