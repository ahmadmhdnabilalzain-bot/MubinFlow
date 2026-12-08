import { fils, type Fils } from "@payroll/engine";
import { addDays } from "@payroll/engine";
import { vatOf } from "../quotebuilder/types";
import { ratePanel } from "./rating";
import { surveyFor } from "./survey";
import type {
  PropertyOption, PropertyRisk, Survey,
} from "./types";

/**
 * A property quotation (broker edition, PL2): the company's risk, up to
 * three insurers' options, the broker's fee, a survey flag and note.
 * Draft, issued, shared with the company, then accepted (never
 * "approved") or declined. Pure transitions: each returns a new copy
 * or throws a plain sentence.
 */
export type PqStatus = "draft" | "issued" | "shared" | "accepted" |
  "declined" | "expired";

export type EligibleOption = Extract<PropertyOption, { eligible: true }>;

export interface PqOption extends EligibleOption { id: string }

export interface PropertyQuote {
  id: string;
  version: number;
  /** A client id of the book, or "prospect:<company name>". */
  clientRef: string;
  clientName: string;
  requestId: string | null;
  oppId: string | null;
  risk: PropertyRisk;
  options: readonly PqOption[];
  recommendedId: string | null;
  brokerFee: Fils;
  validUntil: string | null;
  notes: string;
  survey: Survey;
  status: PqStatus;
  createdOn: string;
  issuedOn: string | null;
  shares: readonly { on: string }[];
  acceptance: { optionId: string; on: string; by: string } | null;
  declined: { on: string; reason: string } | null;
  by: string;
}

export const MAX_OPTIONS = 3;

export class PropertyQuoteError extends Error {}
const fail = (m: string): never => { throw new PropertyQuoteError(m); };

export function newQuote(i: { id: string; clientRef: string;
  clientName: string; requestId: string | null; oppId: string | null;
  risk: PropertyRisk; createdOn: string; by: string }): PropertyQuote {
  return { id: i.id, version: 1, clientRef: i.clientRef,
    clientName: i.clientName, requestId: i.requestId, oppId: i.oppId,
    risk: i.risk, options: [], recommendedId: null, brokerFee: fils(0n),
    validUntil: null, notes: "", survey: surveyFor(i.risk),
    status: "draft", createdOn: i.createdOn, issuedOn: null, shares: [],
    acceptance: null, declined: null, by: i.by };
}

/** The panel rated for this quotation's risk. */
export const panelOf = (q: PropertyQuote): PropertyOption[] =>
  ratePanel(q.risk);

const needDraft = (q: PropertyQuote): void => {
  if (q.status !== "draft") fail(`The quotation is ${q.status}: make a ` +
    "new version to change it.");
};

export function addOption(q: PropertyQuote, o: PropertyOption)
  : PropertyQuote {
  needDraft(q);
  if (!o.eligible) return fail(`${o.insurerName} cannot quote this ` +
    `risk: ${o.reasons.join(" ")}`);
  if (q.options.some((x) => x.insurerId === o.insurerId)) {
    return fail(`${o.insurerName} is already on the quotation.`);
  }
  if (q.options.length >= MAX_OPTIONS) {
    return fail(`A quotation shows at most ${String(MAX_OPTIONS)} options.`);
  }
  const opt: PqOption = { ...o, id: `${q.id}-${o.insurerId}` };
  return { ...q, options: [...q.options, opt],
    recommendedId: q.recommendedId ?? opt.id };
}

export function removeOption(q: PropertyQuote, id: string): PropertyQuote {
  needDraft(q);
  const options = q.options.filter((o) => o.id !== id);
  return { ...q, options, recommendedId: q.recommendedId === id
    ? options[0]?.id ?? null : q.recommendedId };
}

export const setRecommended = (q: PropertyQuote, id: string)
  : PropertyQuote => {
  needDraft(q);
  return q.options.some((o) => o.id === id) ? { ...q, recommendedId: id }
    : fail("That option is not on the quotation.");
};

export const setBrokerFee = (q: PropertyQuote, fee: Fils): PropertyQuote => {
  needDraft(q);
  return fee < 0n ? fail("The fee cannot be negative.")
    : { ...q, brokerFee: fee };
};

export const setSurvey = (q: PropertyQuote, s: Survey): PropertyQuote => {
  needDraft(q);
  return { ...q, survey: s };
};

export interface PqTotals {
  optionId: string;
  netFils: Fils;
  feeFils: Fils;
  vatFils: Fils;
  totalFils: Fils;
}

/** Net premium, the broker's fee, 5% VAT on both, and the total. */
export const totalsOf = (q: PropertyQuote): PqTotals[] =>
  q.options.map((o) => {
    const vat = vatOf(o.netFils) + vatOf(q.brokerFee);
    return { optionId: o.id, netFils: o.netFils, feeFils: q.brokerFee,
      vatFils: fils(vat),
      totalFils: fils(o.netFils + q.brokerFee + vat) };
  });

export const headline = (q: PropertyQuote): PqTotals | null =>
  totalsOf(q).find((t) => t.optionId === q.recommendedId) ??
    totalsOf(q)[0] ?? null;

export function issue(q: PropertyQuote, on: string, days = 30)
  : PropertyQuote {
  if (q.status !== "draft") fail(`The quotation is already ${q.status}.`);
  if (q.options.length === 0) fail("Add at least one option first.");
  if (q.recommendedId === null) fail("Mark one option as recommended.");
  return { ...q, status: "issued", issuedOn: on,
    validUntil: addDays(on, days) };
}

export function share(q: PropertyQuote, on: string): PropertyQuote {
  if (q.status !== "issued" && q.status !== "shared") {
    fail(`A ${q.status} quotation cannot be shared.`);
  }
  return { ...q, status: "shared", shares: [...q.shares, { on }] };
}

export function accept(q: PropertyQuote, optionId: string, on: string,
  by: string): PropertyQuote {
  if (q.status !== "issued" && q.status !== "shared") {
    fail(`A ${q.status} quotation cannot be accepted.`);
  }
  if (q.validUntil !== null && on > q.validUntil) {
    fail(`This quotation was open until ${q.validUntil}.`);
  }
  if (!q.options.some((o) => o.id === optionId)) {
    fail("That option is not on the quotation.");
  }
  return { ...q, status: "accepted", acceptance: { optionId, on, by } };
}

export function decline(q: PropertyQuote, on: string, reason: string)
  : PropertyQuote {
  if (q.status !== "issued" && q.status !== "shared") {
    fail(`A ${q.status} quotation cannot be declined.`);
  }
  return { ...q, status: "declined", declined: { on, reason } };
}

/** Back to a draft with the version number up (an issued or shared
 * quotation only). */
export function revise(q: PropertyQuote): PropertyQuote {
  if (q.status !== "issued" && q.status !== "shared" &&
    q.status !== "expired") fail(`A ${q.status} quotation cannot be ` +
    "revised.");
  return { ...q, version: q.version + 1, status: "draft", issuedOn: null,
    validUntil: null, shares: [], acceptance: null, declined: null };
}
