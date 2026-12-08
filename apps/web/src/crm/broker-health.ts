import type { CrmAction, HealthLeadAction, HealthSaleAction } from "./actions";
import type { CrmHost } from "./state";
import { world } from "./world";

/**
 * The CRM's side of the public health journey (PF2): the visitor
 * becomes a lead with the source "Online quote" and a follow-up task;
 * on payment the lead is converted and the opportunity runs through
 * the stages (proposal form, panel quotation, quotation sent and
 * accepted), is placed, and, when no health answer was yes, the
 * insurer replies, the policy number is issued and the premium is
 * paid. A "yes" stops at the placement and puts the task "Send the
 * declaration to the insurer" on the handler. The steps are the CRM's
 * own reducers, so every rule and gate applies; a refused step leaves
 * the story where it was. Idempotent by `key`.
 */
type Reduce = <S extends CrmHost>(s: S, a: CrmAction) => S;

const idsOf = (xs: readonly { id: string }[]): Set<string> =>
  new Set(xs.map((x) => x.id));

const madeOf = <S extends CrmHost>(before: S, after: S,
  pick: (s: S) => readonly { id: string }[]): string | null => {
  const had = idsOf(pick(before));
  return pick(after).find((x) => !had.has(x.id))?.id ?? null;
};

const leads = (s: CrmHost) => world(s.crm).leads;
const opps = (s: CrmHost) => world(s.crm).opps;
const acts = (s: CrmHost) => world(s.crm).activities;
const quotes = (s: CrmHost) => world(s.crm).quotes;

type Leads = NonNullable<CrmHost["crm"]["healthLeads"]>;

const withHealth = <S extends CrmHost>(s: S, patch: Leads,
  sale?: { key: string; leadId: string | null; oppId: string | null;
    placementId: string | null }): S => ({ ...s, crm: { ...s.crm,
  healthLeads: { ...s.crm.healthLeads, ...patch },
  ...(sale === undefined ? {} : { healthSales: { ...s.crm.healthSales,
    [sale.key]: sale } }) } });

/** Nobody owns an online lead or buyer until the sales team manager
 * gives it out (broker-book, OB1): the story is told by the handler's
 * seat so every rule applies, then what it made is handed back to the
 * queue (owner empty), as the motor journey's rows are. */
const release = <S extends CrmHost>(s: S, a: { leadId: string | null;
  oppId: string | null; by: string; tasksTo: string }): S => {
  const c = s.crm;
  const lead = c.leads.find((l) => l.id === a.leadId);
  const mine = (id: string | null | undefined, o: string): boolean =>
    id !== null && id !== undefined && o === a.by;
  return { ...s, crm: { ...c,
    leads: c.leads.map((l) => l.id === a.leadId ? { ...l, owner: "" } : l),
    opps: c.opps.map((o) => o.id === a.oppId ? { ...o, owner: "" } : o),
    companies: c.companies.map((x) => mine(lead?.companyId, x.owner) &&
      x.id === lead?.companyId ? { ...x, owner: "" } : x),
    contacts: c.contacts.map((x) => mine(lead?.contactId, x.owner) &&
      x.id === lead?.contactId ? { ...x, owner: "" } : x),
    // The tasks wait on the sales team manager, who gives the lead out.
    activities: c.activities.map((x) => x.owner === a.by &&
      (x.recordId === a.leadId || x.recordId === a.oppId)
      ? { ...x, owner: a.tasksTo } : x) } };
};

/** The journey's own word: the public home journey (PL1) uses the
 * same story with the offer type "home". */
const journeyOf = (offerType: string): string =>
  offerType === "home" ? "home" : "health";

/** An unfinished quote: the lead and one follow-up task. */
export function healthLead<S extends CrmHost>(s: S, a: HealthLeadAction,
  reduce: Reduce): S {
  if (s.crm.healthLeads?.[a.key] !== undefined) return s;
  const by = a.by;
  const on = a.on;
  const first = reduce(s, { type: "crm-lead-save", by, on, lead: {
    id: "", name: a.name, contactName: a.name, email: a.email,
    phone: a.phone, source: a.source ?? "online-quote", offerType: a.offerType,
    values: { emirate: a.emirate }, note: a.note } });
  const leadId = first === s ? null : madeOf(s, first, leads);
  if (leadId === null) return s;
  const second = reduce(first, { type: "crm-activity-add", by, on,
    activity: { type: "follow-up", kind: "task",
      subject: `Follow up the unfinished online quote: ${a.name}`,
      note: a.note, recordKind: "lead", recordId: leadId, owner: by,
      due: on } });
  const followUpId = second === first ? null : madeOf(first, second, acts);
  return withHealth(release(second, { leadId, oppId: null, by,
    tasksTo: a.tasksTo ?? by }),
    { [a.key]: { leadId, followUpId } });
}

/** The purchase, told through the CRM's own steps. */
export function healthSale<S extends CrmHost>(s: S, a: HealthSaleAction,
  reduce: Reduce): S {
  if (s.crm.healthSales?.[a.saleId] !== undefined) return s;
  const by = a.by;
  const on = a.on;
  let cur: S = s;
  const go = (x: CrmAction): boolean => {
    const out = reduce(cur, x);
    if (out === cur) return false;
    cur = out;
    return true;
  };
  const known = cur.crm.healthLeads?.[a.key];
  if (known === undefined) {
    cur = healthLead(cur, { type: "broker-health-lead", key: a.key,
      name: a.name, email: a.email, phone: a.phone,
      offerType: a.offerType, emirate: a.emirate, note: a.note,
      ...(a.source === undefined ? {} : { source: a.source }),
      ...(a.tasksTo === undefined ? {} : { tasksTo: a.tasksTo }), by, on },
    reduce);
  }
  const leadId = cur.crm.healthLeads?.[a.key]?.leadId ?? null;
  const followUpId = cur.crm.healthLeads?.[a.key]?.followUpId ?? null;
  const record = (oppId: string | null, placementId: string | null): S =>
    withHealth(release(cur, { leadId, oppId, by,
      tasksTo: a.tasksTo ?? by }), {},
      { key: a.saleId, leadId, oppId, placementId });
  if (leadId === null) return record(null, null);
  if (followUpId !== null) {
    go({ type: "crm-activity-done", id: followUpId, by, on });
  }
  const before = cur;
  if (!go({ type: "crm-lead-convert", id: leadId, by, on,
    oppName: `${a.name}: ${a.planName} (online)`, value: a.netFils,
    closeBy: on })) return record(null, null);
  const oppId = leads(cur).find((l) => l.id === leadId)?.oppId ??
    madeOf(before, cur, opps);
  if (oppId === null || oppId === undefined) return record(null, null);
  const staged = go({ type: "crm-attach", recordKind: "opportunity",
    recordId: oppId, kind: "proposal-form", by, on,
    name: `Proposal form, online ${journeyOf(a.offerType)} journey.pdf` })
    && go({ type: "crm-opp-move", id: oppId, stage: "risk-assessment",
      lostReason: "", by, on })
    && go({ type: "crm-opp-move", id: oppId, stage: "insurer-submission",
      lostReason: "", by, on })
    && go({ type: "crm-attach", recordKind: "opportunity",
      recordId: oppId, kind: "panel-quotation", by, on,
      name: `Insurer panel quotation, online ${journeyOf(a.offerType)} ` +
      "journey.pdf" })
    && go({ type: "crm-opp-move", id: oppId, stage: "quote-comparison",
      lostReason: "", by, on });
  if (!staged) return record(oppId, null);
  const mid = cur;
  if (!go({ type: "crm-quote-save", by, on, quote: { id: "", oppId,
    validUntil: "", note: "Bought online.", lines: [{
      offerType: a.offerType, qtyMilli: 1000,
      description: `${a.insurerName}: ${a.planName}`, unit: a.netFils,
      discountBp: 0 }] } })) return record(oppId, null);
  const qid = madeOf(mid, cur, quotes);
  if (qid === null) return record(oppId, null);
  const placed = go({ type: "crm-quote-submit", id: qid, by, on })
    && go({ type: "crm-quote-send", id: qid, by, on })
    && go({ type: "crm-quote-answer", id: qid, verdict: "accepted", by,
      on })
    && go({ type: "crm-broker-place", oppId, insurerId: a.insurerId, by,
      on });
  const pl = (cur.crm.placements ?? []).find((p) => p.oppId === oppId);
  if (!placed || pl === undefined) return record(oppId, null);
  // The premium book names the client by the placement's company id.
  cur = { ...cur, crm: { ...cur.crm, placements:
    (cur.crm.placements ?? []).map((x) => x.id === pl.id
      ? { ...x, companyId: a.clientId } : x) } };
  if (a.review) {
    go({ type: "crm-activity-add", by, on, activity: {
      type: "insurer-chase", kind: "task", recordKind: "opportunity",
      recordId: oppId, owner: by, due: on,
      subject: `Send the declaration to the insurer: ${a.name}`,
      note: "A health declaration answer was yes. The policy is with " +
        "the insurer for review." } });
    return record(oppId, pl.id);
  }
  go({ type: "crm-broker-confirm", id: pl.id, by, on });
  go({ type: "crm-broker-issue", id: pl.id, insurer: a.insurerName, by,
    on });
  go({ type: "crm-broker-paid", id: pl.id, by, on });
  return record(oppId, pl.id);
}
