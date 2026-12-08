import { formatAed, type Fils } from "@payroll/engine";
import { daysToEnd, renewalWindow, type PropertyPolicy } from "./policy";
import type { PropertyEndorsement, PropertyRequest, PropertyState }
  from "./state";
import { allPolicies } from "./state";
import type { PropertyQuote } from "./quote";
import type { PropertyClaim } from "./claims";
import { SUM_KEYS, type Location } from "./types";

/** "AED 5,351.00" from fils. */
export const aedText = (f: Fils): string => formatAed(f);

/** The ids of a lead's owner, when the request made a lead. */
export interface Owned { clientRef: string; leadId: string | null }

/** The sum insured at a location, whole fils. */
export const locationTotal = (l: Location): bigint => SUM_KEYS.reduce(
  (t, k) => t + l.sums[k], 0n);

export const policiesOf = (p: PropertyState, clientId: string)
  : PropertyPolicy[] => allPolicies(p).filter((x) => x.clientId ===
  clientId);

export const quotesOf = (p: PropertyState): PropertyQuote[] =>
  Object.values(p.quotes).sort((a, b) => b.id.localeCompare(a.id));

export const quotesForClient = (p: PropertyState, clientId: string)
  : PropertyQuote[] => quotesOf(p).filter((q) => q.clientRef === clientId);

/** Requests with no quotation made from them yet. */
export const waitingRequests = (p: PropertyState): PropertyRequest[] =>
  p.requests.filter((r) => !Object.values(p.quotes).some((q) =>
    q.requestId === r.id));

export const claimsOf = (p: PropertyState, policyId: string)
  : PropertyClaim[] => p.claims.filter((c) => c.policyId === policyId);

export const changesOf = (p: PropertyState, policyId: string)
  : PropertyEndorsement[] => p.endorsements.filter((e) =>
  e.policyId === policyId && !e.undone);

/** The renewal state of a policy on the demo's day. */
export function renewalOf(p: PropertyPolicy, today: string):
  { days: number; window: 45 | 30 | 15 | null } {
  const days = daysToEnd(p, today);
  return { days, window: renewalWindow(days) };
}

/** Where a company's request or quotation comes from in the book:
 * a client id for an existing client, else the company's own name. */
export const clientRefOf = (r: PropertyRequest): string =>
  r.clientId ?? `prospect:${r.company}`;

/** "Warehouse 12, Sharjah": the area is left out when it only repeats
 * the name of the location. */
export const placeOf = (l: Location): string =>
  l.area === "" || l.area === l.label ? `${l.label}, ${l.emirate}`
    : `${l.label}, ${l.area}, ${l.emirate}`;
