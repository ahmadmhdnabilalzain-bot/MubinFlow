import type { CrmOpportunity, CrmQuote } from "../api/contract";
import type {
  AcceptAction, CrmAction, UnacceptAction,
} from "./actions";
import type { CrmHost } from "./state";
import { world } from "./world";

/**
 * A client's acceptance of a broker quotation (W12b) reaches the sales
 * desk (W3): the opportunity (made here for a prospect) goes to
 * binding and the accepted quotation joins "Bind and issue", with the
 * accepted option's insurer and premium. Pure state steps, broker
 * company only; the bank's CRM never takes them. Ids are derived from
 * the quotation id, so a replay or an undo finds the same rows.
 */
type Reduce = <S extends CrmHost>(s: S, a: CrmAction) => S;

export const acceptedOppId = (a: { oppId: string | null;
  crmOppId?: string | null | undefined; quoteId: string }): string =>
  a.crmOppId != null ? a.crmOppId
    : a.oppId === null ? `bq-opp-${a.quoteId}` : `b-${a.oppId}`;
export const acceptedQuoteId = (quoteId: string): string => `bq-${quoteId}`;

const without = <T extends { id: string }>(xs: readonly T[], id: string):
  T[] => xs.filter((x) => x.id !== id);

export function acceptOnDesk<S extends CrmHost>(s: S, a: AcceptAction,
  reduce: Reduce): S {
  const id = acceptedOppId(a);
  const w = world(s.crm);
  const known = w.opps.find((o) => o.id === id);
  if (((a.oppId !== null || a.crmOppId != null) &&
    known === undefined) ||
    known?.stage === "issued") return s;
  const opp: CrmOpportunity = known === undefined ? { id,
    name: `${a.clientName}: ${a.offerLabel}`, companyId: null,
    contactId: null, leadId: null, offerType: a.offerType, stage: "binding",
    value: a.premiumFils, closeBy: a.on, owner: s.crm.opps[0]?.owner ?? "",
    on: a.on, values: {}, note: "", lostReason: "", closedOn: null,
    termMonths: null, renewsOppId: null } : { ...known, stage: "binding" };
  const n = Math.max(0, ...w.quotes.filter((q) => q.oppId === id)
    .map((q) => q.current.n)) + 1;
  const lines = [{ id: `${acceptedQuoteId(a.quoteId)}-p`,
    offerType: a.offerType, description: `${a.insurerName}: ${a.planName}`,
    qtyMilli: 1000, unit: a.premiumFils, discountBp: 0 },
  ...(a.feeFils > 0 ? [{ id: `${acceptedQuoteId(a.quoteId)}-f`,
    offerType: a.offerType, description: "Broker fee", qtyMilli: 1000,
    unit: a.feeFils, discountBp: 0 }] : [])];
  const quote: CrmQuote = { id: acceptedQuoteId(a.quoteId), ref: a.quoteId,
    oppId: id, companyId: opp.companyId, contactId: opp.contactId,
    current: { n, lines, validUntil: a.validUntil, by: a.by, on: a.on,
      note: "" }, history: [], state: "accepted", by: a.by, on: a.on,
    submittedBy: a.by, needs: null, decidedBy: null, decidedOn: null,
    decideReason: "", sentOn: null, answeredOn: a.on, nudges: [],
    customerId: null, invoiceDraftId: null };
  const next: S = { ...s, crm: { ...s.crm,
    accepted: { ...s.crm.accepted, [a.quoteId]: known?.stage ?? null },
    opps: [...without(s.crm.opps, id), opp],
    quotes: [...without(s.crm.quotes, quote.id), quote] } };
  return reduce(next, { type: "crm-attach", recordKind: "opportunity",
    recordId: id, kind: "client-acceptance",
    name: `Client acceptance, ${a.quoteId}.pdf`, by: a.by, on: a.on });
}

/** Undo: take the accepted quotation off the desk and put the
 * opportunity back where it was (a prospect's opportunity is removed). */
export function unacceptOnDesk<S extends CrmHost>(s: S, a: UnacceptAction):
  S {
  const id = acceptedOppId(a);
  if ((s.crm.placements ?? []).some((p) => p.oppId === id)) return s;
  const was = s.crm.accepted?.[a.quoteId];
  if (was === undefined) return s;
  const { [a.quoteId]: _gone, ...rest } = s.crm.accepted!;
  return { ...s, crm: { ...s.crm, accepted: rest,
    quotes: without(s.crm.quotes, acceptedQuoteId(a.quoteId)),
    opps: was === null ? without(s.crm.opps, id)
      : s.crm.opps.map((o) => o.id === id ? { ...o, stage: was } : o) } };
}
