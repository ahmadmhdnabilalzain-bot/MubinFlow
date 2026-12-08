import { fils, type Fils } from "@payroll/engine";
import { addDays } from "@payroll/engine";
import { vatOf } from "../quotebuilder/types";
import type { PqOption, PropertyQuote } from "./quote";
import type {
  CoverCode, CoverLine, Limits, Location, PropertyLine, PropertyRisk,
  TermLine,
} from "./types";

/**
 * A company property policy, and the steps that make one from an
 * accepted quotation: placing the risk with the insurer, the insurer's
 * cover note, the policy number, then the premium. Pure.
 */
export interface PropertyPolicy {
  id: string;
  policyNo: string;
  clientId: string;
  clientName: string;
  line: PropertyLine;
  insurerId: string;
  insurerName: string;
  activity: PropertyRisk["activity"];
  detail: string;
  start: string;
  end: string;
  locations: readonly Location[];
  covers: readonly CoverCode[];
  limits: Limits;
  lines: readonly CoverLine[];
  netFils: Fils;
  vatFils: Fils;
  totalFils: Fils;
  deductibles: readonly TermLine[];
  subLimits: readonly TermLine[];
  exclusions: readonly string[];
  producer: string;
  handler: string;
  quoteId: string | null;
  issuedOn: string;
  surveyRequired: boolean;
  /** True for the policies the demo opens with. */
  seeded: boolean;
}

export const PLAN_NAME: Readonly<Record<PropertyLine, string>> = {
  office: "Offices and shops property",
  factory: "Factories and warehouses property",
};

/** The offer type the sales desk and the premium book use. */
export const offerTypeOf = (l: PropertyLine): string =>
  l === "office" ? "property-office" : "property-factory";

export const lineOfOffer = (offerType: string): PropertyLine | null =>
  offerType === "property-office" ? "office"
    : offerType === "property-factory" ? "factory" : null;

export const policyId = (n: number): string =>
  `ppol-${String(n).padStart(3, "0")}`;

export const policyNumber = (on: string, n: number): string =>
  `PN-PRP-${on.slice(0, 4)}-${String(n).padStart(4, "0")}`;

/** The last day of a policy year that starts on `start`. */
export const yearEnd = (start: string): string => {
  const [y, m, d] = start.split("-").map(Number) as [number, number,
    number];
  return addDays(new Date(Date.UTC(y + 1, m - 1, d)).toISOString()
    .slice(0, 10), -1);
};

/** The placement of an accepted quotation with an insurer, a step at a
 * time. The fields after `policyNo` are the same ones the premium book
 * reads from any issued policy. */
export interface PropertyPlacement {
  id: string;
  /** "quote" for a new policy, "endorsement" for an added charge. */
  source: "quote" | "endorsement";
  quoteId: string;
  optionId: string;
  insurerId: string;
  clientId: string;
  placedOn: string;
  placedBy: string;
  confirmedOn: string | null;
  policyNo: string | null;
  issuedOn: string | null;
  paidOn: string | null;
  netFils: number;
  vatFils: number;
  totalFils: number;
  offerType: string;
  companyId: string;
  policyId: string | null;
}

export const placementId = (n: number): string =>
  `ppl-${String(n).padStart(3, "0")}`;

export type PlacementStep = "placing" | "cover-confirmed" | "issued" |
  "paid";
export const stepOf = (p: PropertyPlacement): PlacementStep =>
  p.paidOn !== null ? "paid" : p.policyNo !== null ? "issued"
    : p.confirmedOn !== null ? "cover-confirmed" : "placing";

export function placementFor(q: PropertyQuote, o: PqOption, n: number,
  on: string, by: string): PropertyPlacement {
  const net = o.netFils + q.brokerFee;
  const vat = vatOf(o.netFils) + vatOf(q.brokerFee);
  return { id: placementId(n), source: "quote", quoteId: q.id,
    optionId: o.id, insurerId: o.insurerId, clientId: q.clientRef,
    placedOn: on, placedBy: by, confirmedOn: null, policyNo: null,
    issuedOn: null, paidOn: null, netFils: Number(net),
    vatFils: Number(vat), totalFils: Number(net + vat),
    offerType: offerTypeOf(q.risk.line), companyId: q.clientRef,
    policyId: null };
}

/** The policy an issued placement makes (the premium is the option's;
 * the broker's fee is a separate line of the invoice). */
export function policyFrom(q: PropertyQuote, o: PqOption,
  p: PropertyPlacement, n: number, who: { producer: string;
    handler: string }): PropertyPolicy {
  const on = p.issuedOn ?? p.placedOn;
  return { id: policyId(n), policyNo: p.policyNo ?? "", clientId:
    q.clientRef, clientName: q.clientName, line: q.risk.line,
  insurerId: o.insurerId, insurerName: o.insurerName,
  activity: q.risk.activity, detail: q.risk.detail, start: on,
  end: yearEnd(on), locations: q.risk.locations, covers: q.risk.covers,
  limits: q.risk.limits, lines: o.lines, netFils: o.netFils,
  vatFils: vatOf(o.netFils), totalFils: fils(o.netFils +
    vatOf(o.netFils)), deductibles: o.deductibles,
  subLimits: o.subLimits, exclusions: o.exclusions,
  producer: who.producer, handler: who.handler, quoteId: q.id,
  issuedOn: on, surveyRequired: q.survey.required, seeded: false };
}

/** Days from `today` to the policy's last day (negative once ended). */
export function daysToEnd(p: Pick<PropertyPolicy, "end">, today: string)
  : number {
  const a = Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1,
    +today.slice(8, 10));
  const b = Date.UTC(+p.end.slice(0, 4), +p.end.slice(5, 7) - 1,
    +p.end.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

/** The renewal window a policy is in: 45, 30 or 15 days to go. */
export function renewalWindow(days: number): 45 | 30 | 15 | null {
  if (days < 0 || days > 45) return null;
  return days <= 15 ? 15 : days <= 30 ? 30 : 45;
}
