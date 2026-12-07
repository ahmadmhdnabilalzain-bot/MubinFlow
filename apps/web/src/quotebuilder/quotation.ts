import { addDays, isoValid } from "@payroll/engine/crm";
import { type Fils } from "@payroll/engine";
import { QuoteBuilderError as E } from "./errors";
import { optionNet, type QuoteOption } from "./options";
import type { MedicalRisk, MotorRisk } from "./rating-types";
import { ZERO, needMoney, sumFils, vatOf } from "./types";

export type QuoteStatus =
  "draft" | "issued" | "shared" | "accepted" | "expired" | "declined";
export type QuoteRisk = MotorRisk | MedicalRisk;
export type Channel =
  "email" | "whatsapp" | "phone" | "in_person" | "portal";

export const MAX_OPTIONS = 3;

export interface Acceptance {
  optionId: string;
  /** ISO day or ISO date-time, as passed in. */
  at: string;
  channel: Channel;
}

export interface Share {
  on: string;
  channel: Channel;
}

export interface Quotation {
  id: string;
  version: number;
  /** A client id or a prospect reference. */
  clientRef: string;
  risk: QuoteRisk;
  options: readonly QuoteOption[];
  recommendedId: string | null;
  /** The broker's fee before VAT; zero when none. */
  brokerFee: Fils;
  validUntil: string | null;
  notes: string;
  terms: string;
  status: QuoteStatus;
  createdOn: string;
  issuedOn: string | null;
  shares: readonly Share[];
  acceptance: Acceptance | null;
  declined: { at: string; reason: string } | null;
  /** Earlier versions, oldest first, exactly as they stood. */
  history: readonly QuotationVersion[];
}

export type QuotationVersion = Omit<Quotation, "history">;

/** The figures for one option once the broker's fee is added. */
export interface OptionTotals {
  optionId: string;
  premium: Fils;
  addOns: Fils;
  brokerFee: Fils;
  subtotal: Fils;
  /** 5% VAT on premium and add-ons (half up). */
  premiumVat: Fils;
  /** 5% VAT on the broker's fee (half up). */
  feeVat: Fils;
  vat: Fils;
  total: Fils;
}

const day = (s: string): string => s.slice(0, 10);
const dateOk = (s: string): boolean =>
  /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/.test(s) &&
  isoValid(day(s));
const needDate = (s: string, what: string): string => {
  if (!dateOk(s)) throw new E("BAD_DATE", `${what} is not a real date`);
  return s;
};

function needDraft(q: Quotation): void {
  if (q.status !== "draft") {
    throw new E("NOT_EDITABLE",
      `Quotation is ${q.status}; make a new version to change it`);
  }
}

/** A new draft, version 1, with no options and no fee. */
export function create(i: { id: string; clientRef: string; risk: QuoteRisk;
  createdOn: string; notes?: string; terms?: string }): Quotation {
  if (i.id.trim() === "" || i.clientRef.trim() === "") {
    throw new E("BAD_RISK", "A quotation needs an id and a client reference");
  }
  return { id: i.id, version: 1, clientRef: i.clientRef, risk: i.risk,
    options: [], recommendedId: null, brokerFee: ZERO, validUntil: null,
    notes: i.notes ?? "", terms: i.terms ?? "", status: "draft",
    createdOn: needDate(i.createdOn, "Created date"), issuedOn: null,
    shares: [], acceptance: null, declined: null, history: [] };
}

/** Adds an option (at most three). The first one is recommended. */
export function addOption(q: Quotation, o: QuoteOption): Quotation {
  needDraft(q);
  if (o.line !== q.risk.line) {
    throw new E("WRONG_LINE", `A ${o.line} option cannot go on a ` +
      `${q.risk.line} quotation`);
  }
  if (q.options.some((x) => x.id === o.id)) {
    throw new E("DUPLICATE_OPTION", `Option ${o.id} is already there`);
  }
  if (q.options.length >= MAX_OPTIONS) {
    throw new E("TOO_MANY_OPTIONS",
      `A quotation shows at most ${MAX_OPTIONS} options`);
  }
  needMoney(o.premium, "Premium");
  needMoney(o.excess, "Excess");
  o.addOns.forEach((a) => needMoney(a.price, "Add-on price"));
  return { ...q, options: [...q.options, o],
    recommendedId: q.recommendedId ?? o.id };
}

/** Takes an option off. A removed recommendation passes to a lone rest. */
export function removeOption(q: Quotation, optionId: string): Quotation {
  needDraft(q);
  if (!q.options.some((x) => x.id === optionId)) {
    throw new E("NO_SUCH_OPTION", `No option ${optionId}`);
  }
  const options = q.options.filter((x) => x.id !== optionId);
  const kept = q.recommendedId === optionId ? null : q.recommendedId;
  return { ...q, options,
    recommendedId: kept ?? (options.length === 1 ? options[0]!.id : null) };
}

/** Marks exactly one of the options as recommended. */
export function setRecommended(q: Quotation, optionId: string): Quotation {
  needDraft(q);
  if (!q.options.some((x) => x.id === optionId)) {
    throw new E("NO_SUCH_OPTION", `No option ${optionId}`);
  }
  return { ...q, recommendedId: optionId };
}

/** The broker's fee before VAT; zero or more. */
export function setBrokerFee(q: Quotation, fee: Fils): Quotation {
  needDraft(q);
  return { ...q, brokerFee: needMoney(fee, "Broker fee") };
}

export function setNotes(q: Quotation, notes: string, terms: string):
  Quotation {
  needDraft(q);
  return { ...q, notes, terms };
}

/** Subtotal, VAT and total for each option, with the fee added. */
export function totals(q: Quotation): OptionTotals[] {
  return q.options.map((o) => {
    const addOns = sumFils(o.addOns.map((a) => a.price));
    const net = optionNet(o);
    const premiumVat = vatOf(net);
    const feeVat = vatOf(q.brokerFee);
    const subtotal = sumFils([net, q.brokerFee]);
    const vat = sumFils([premiumVat, feeVat]);
    return { optionId: o.id, premium: o.premium, addOns,
      brokerFee: q.brokerFee, subtotal, premiumVat, feeVat, vat,
      total: sumFils([subtotal, vat]) };
  });
}

/** Draft to issued. Needs an option, a recommended one, a valid day. */
export function issue(q: Quotation, i: { on: string; validUntil: string }):
  Quotation {
  if (q.status !== "draft") {
    throw new E("NOT_DRAFT", `Quotation is already ${q.status}`);
  }
  if (q.options.length === 0) {
    throw new E("NOTHING_TO_ISSUE", "Add at least one option first");
  }
  if (q.recommendedId === null ||
    !q.options.some((o) => o.id === q.recommendedId)) {
    throw new E("NO_RECOMMENDED", "Mark one option as recommended first");
  }
  needDate(i.on, "Issue date");
  needDate(i.validUntil, "Valid-until date");
  if (day(i.validUntil) < day(i.on)) {
    throw new E("BAD_DATE", "Valid-until cannot be before the issue date");
  }
  return { ...q, status: "issued", issuedOn: i.on,
    validUntil: day(i.validUntil) };
}

/** Records that the quotation went to the client (simulated send). */
export function share(q: Quotation, s: Share): Quotation {
  if (q.status !== "issued" && q.status !== "shared") {
    throw new E("NOT_OPEN", `A ${q.status} quotation cannot be shared`);
  }
  needDate(s.on, "Share date");
  return { ...q, status: "shared", shares: [...q.shares, s] };
}

/** A change to an issued quotation: v2 draft, v1 kept in history. */
export function revise(q: Quotation): Quotation {
  if (q.status === "draft" || q.status === "accepted" ||
    q.status === "declined") {
    throw new E("CANNOT_REVISE", `A ${q.status} quotation cannot be revised`);
  }
  const { history, ...old } = q;
  return { ...q, version: q.version + 1, status: "draft", issuedOn: null,
    validUntil: null, shares: [], acceptance: null, declined: null,
    history: [...history, old] };
}

/** The client takes one option. Not on a draft or an expired one. */
export function accept(q: Quotation, a: Acceptance): Quotation {
  if (q.status === "expired") {
    throw new E("QUOTE_EXPIRED", "This quotation has expired");
  }
  if (q.status !== "issued" && q.status !== "shared") {
    throw new E("NOT_OPEN", `A ${q.status} quotation cannot be accepted`);
  }
  needDate(a.at, "Acceptance time");
  if (q.validUntil !== null && day(a.at) > q.validUntil) {
    throw new E("QUOTE_EXPIRED",
      `Valid until ${q.validUntil}; it is too late to accept`);
  }
  if (!q.options.some((o) => o.id === a.optionId)) {
    throw new E("NO_SUCH_OPTION", `No option ${a.optionId}`);
  }
  return { ...q, status: "accepted", acceptance: { ...a } };
}

/** The client says no. */
export function decline(q: Quotation, d: { at: string; reason: string }):
  Quotation {
  if (q.status !== "issued" && q.status !== "shared") {
    throw new E("NOT_OPEN", `A ${q.status} quotation cannot be declined`);
  }
  needDate(d.at, "Decline time");
  return { ...q, status: "declined", declined: { ...d } };
}

/** Moves an open quotation past its day to expired; else refuses. */
export function expire(q: Quotation, today: string): Quotation {
  if (q.status !== "issued" && q.status !== "shared") {
    throw new E("NOT_OPEN", `A ${q.status} quotation cannot expire`);
  }
  needDate(today, "Today");
  if (q.validUntil === null || day(today) <= q.validUntil) {
    throw new E("NOT_YET_EXPIRED",
      `Valid until ${q.validUntil ?? "no date"}; it has not passed`);
  }
  return { ...q, status: "expired" };
}

/** The last day the quotation is open, `days` after `on`. */
export const validityFrom = (on: string, days: number): string =>
  addDays(day(needDate(on, "Date")), days);
