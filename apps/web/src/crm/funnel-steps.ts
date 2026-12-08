import type {
  CrmActivity, CrmAttachment, CrmCompany, CrmContact, CrmEvent, CrmLead,
  CrmOpportunity, CrmQuote,
} from "../api/contract";
import type { FunnelLeadAction, FunnelPaidAction } from "./actions";
import type { Placement } from "./issue-logic";
import type { CrmHost } from "./state";
import { put } from "./state-util";

/**
 * The sales desk's side of the public quote journey (broker edition,
 * PF1). Pure state steps for the broker company only. Ids come from the
 * journey's key, so a replay finds the same rows and a second payment
 * of the same journey changes nothing. A step writes the rows itself,
 * as `broker-seed` does, so a visitor with no seat can reach the desk
 * through these two actions only.
 *
 *   lead: the visitor becomes a lead (source "online-quote"); a saved,
 *         unpaid quote also puts a follow-up on the handler.
 *   paid: the client (matched by mobile or email, else new), the won
 *         opportunity, the accepted quotation, the issued and paid
 *         placement (so Bind and issue and the premium book show it) and
 *         the handler's "Check the documents for <policy>" task.
 */
/** Nobody owns an online lead or buyer until the sales team manager
 * gives it out (broker-book, OB1): it waits in "New leads to assign". */
const HANDLER = "";
const SOURCE = "online-quote";

export const leadIdOf = (key: string): string => `b-lead-fn-${key}`;
export const oppIdOf = (key: string): string => `b-opp-fn-${key}`;
export const placementIdOf = (key: string): string => `b-plc-fn-${key}`;
export const companyIdOf = (clientId: string): string =>
  `b-comp-${clientId}`;
export const contactIdOf = (clientId: string): string =>
  `b-cont-${clientId}`;

const ev = (kind: CrmEvent["recordKind"], id: string, on: string, by: string,
  k: string, text: string, n: number): CrmEvent => ({
  id: `b-ev-fn-${id}-${n}`, recordKind: kind, recordId: id, on, by,
  kind: k, text });

export function funnelLead<S extends CrmHost>(s: S, a: FunnelLeadAction):
  S {
  const id = leadIdOf(a.key);
  const was = s.crm.leads.find((l) => l.id === id);
  if (was?.state === "converted") return s;
  const lead: CrmLead = { id, name: a.name,
    contactName: a.name, email: a.email, phone: a.phone, source: SOURCE,
    offerType: "motor-comprehensive", state: a.saved === null ? "new"
      : "working", owner: HANDLER, on: was?.on ?? a.on,
    values: { emirate: a.emirate.replace("_", "-") },
    note: a.campaignId === null ? "Online quote, motor."
      : `Online quote, motor. Campaign ${a.campaignId}.`, reason: "",
    companyId: null, contactId: null, oppId: null };
  let events = s.crm.events;
  if (was === undefined) {
    events = [...events, ev("lead", id, a.on, a.by, "created",
      "Online quote begun", 1)];
  }
  let activities = s.crm.activities;
  if (a.saved !== null) {
    const act: CrmActivity = { id: `b-act-fn-${a.key}-follow`,
      type: "follow-up", kind: "task",
      subject: "Follow up the unfinished online quote",
      note: `Quote with ${a.saved.insurerName} saved, not paid.`,
      recordKind: "lead", recordId: id, owner: HANDLER,
      due: a.saved.followUpOn, doneOn: null, doneBy: null, by: a.by,
      on: a.on, origin: "hand" };
    if (!activities.some((x) => x.id === act.id)) {
      activities = put(activities, act);
      events = [...events, ev("lead", id, a.on, a.by, "activity",
        act.subject, 2)];
    }
  }
  return { ...s, crm: { ...s.crm, leads: put(s.crm.leads, lead), events,
    activities } };
}

export function funnelPaid<S extends CrmHost>(s: S, a: FunnelPaidAction):
  S {
  const oppId = oppIdOf(a.key);
  if (s.crm.opps.some((o) => o.id === oppId)) return s;
  const company: CrmCompany = { id: companyIdOf(a.clientId), name: a.name,
    nameAr: "", trn: "", city: cityOf(a.emirate), owner: HANDLER,
    on: a.on, customerId: null };
  const contact: CrmContact = { id: contactIdOf(a.clientId), name: a.name,
    title: "Client", companyId: company.id, email: a.email,
    phone: a.phone, owner: HANDLER, on: a.on };
  const leadId = leadIdOf(a.key);
  const lead0 = s.crm.leads.find((l) => l.id === leadId);
  const lead: CrmLead = { ...(lead0 ??
    { id: leadId, name: a.name, contactName: a.name, email: a.email,
      phone: a.phone, source: SOURCE, offerType: "motor-comprehensive",
      owner: HANDLER, on: a.on, values: {}, note: "", reason: "" }),
  // New until the manager gives it out and someone works it (OB2): the
  // sale does not make the lead "Converted" by itself.
  state: lead0?.state === "working" ? "working" : "new",
  companyId: company.id, contactId: contact.id,
  oppId } as CrmLead;
  const total = a.netFils + a.vatFils;
  const opp: CrmOpportunity = { id: oppId,
    name: `${a.name}: Motor (online quote)`, companyId: company.id,
    contactId: contact.id, leadId, offerType: "motor-comprehensive",
    stage: "issued", value: a.netFils, closeBy: a.on, owner: HANDLER,
    on: a.on, values: { emirate: a.emirate.replace("_", "-"),
      "policy-number": a.policyNo, insurer: a.insurerName },
    note: a.campaignId === null ? "Bought online."
      : `Bought online. Campaign ${a.campaignId}.`, lostReason: "",
    closedOn: a.on, termMonths: 12, renewsOppId: null };
  const quoteId = `b-quote-fn-${a.key}`;
  const quote: CrmQuote = { id: quoteId, ref: `ONL-${a.key}`, oppId,
    companyId: company.id, contactId: contact.id,
    current: { n: 1, lines: [{ id: `${quoteId}-p`,
      offerType: "motor-comprehensive",
      description: `${a.insurerName}: ${a.planName}`, qtyMilli: 1000,
      unit: a.netFils, discountBp: 0 }], validUntil: a.on, by: a.by,
    on: a.on, note: "" }, history: [], state: "accepted", by: a.by,
  on: a.on, submittedBy: a.by, needs: null, decidedBy: null,
  decidedOn: null, decideReason: "", sentOn: null, answeredOn: a.on,
  nudges: [], customerId: null, invoiceDraftId: null };
  const plc: Placement = { id: placementIdOf(a.key), oppId, quoteId,
    insurerId: a.insurerId, placedOn: a.on, placedBy: a.by,
    confirmedOn: a.on, policyNo: a.policyNo, issuedOn: a.on,
    issuedBy: a.by, paidOn: a.on, invoiceNo: a.invoiceNo,
    certificateNo: a.certificateNo, totalFils: total, netFils: a.netFils,
    vatFils: a.vatFils, offerType: "motor-comprehensive",
    companyId: company.id };
  const att = (n: number, kind: string, name: string): CrmAttachment =>
    ({ id: `b-att-fn-${a.key}-${n}`, kind, name, recordKind: "opportunity",
      recordId: oppId, by: a.by, on: a.on });
  const attachments = [...s.crm.attachments,
    att(1, "client-acceptance", `Client acceptance, ${quote.ref}.pdf`),
    att(2, "policy-schedule", `Policy schedule, ${a.policyNo}.pdf`),
    att(3, "certificate", `Insurance certificate, ${a.certificateNo}.pdf`)];
  const docs: CrmActivity = { id: `b-act-fn-${a.key}-docs`,
    type: "follow-up", kind: "task",
    subject: `Check the documents for ${a.policyNo}`,
    note: "The client added the registration card and the test " +
      "certificate online (sample files in the Demo).",
    recordKind: "opportunity", recordId: oppId, owner: HANDLER,
    due: a.checkOn, doneOn: null, doneBy: null, by: a.by, on: a.on,
    origin: "hand" };
  const follow = s.crm.activities.find((x) =>
    x.id === `b-act-fn-${a.key}-follow`);
  const closed: CrmActivity[] = follow === undefined || follow.doneOn
    !== null ? [] : [{ ...follow, doneOn: a.on, doneBy: a.by }];
  const activities = [...closed.reduce((xs, x) => put(xs, x),
    s.crm.activities), docs];
  const events = [...s.crm.events,
    ev("opportunity", oppId, a.on, a.by, "created", "Bought online", 1),
    ev("opportunity", oppId, a.on, a.by, "moved", "issued", 2)];
  return { ...s, crm: { ...s.crm, companies: put(s.crm.companies, company),
    contacts: put(s.crm.contacts, contact), leads: put(s.crm.leads, lead),
    opps: put(s.crm.opps, opp), quotes: put(s.crm.quotes, quote),
    placements: [...(s.crm.placements ?? []), plc], attachments,
    activities, events } };
}

const cityOf = (emirate: string): string =>
  emirate === "abu_dhabi" ? "Abu Dhabi" : emirate === "sharjah"
    ? "Sharjah" : "Dubai";
