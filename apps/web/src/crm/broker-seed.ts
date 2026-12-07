import type {
  CrmActivity, CrmAttachment, CrmCompany, CrmContact, CrmLead,
  CrmOpportunity, CrmQuote, CrmQuoteLine, CrmQuoteState, CrmRecordKind,
  CrmRenewal,
} from "../api/contract";
import { addDays } from "@payroll/engine/crm";
import type {
  BrokerBook, BrokerClient, BrokerStage, Opportunity, Quote, StaffSlot,
} from "../demo/data/adapter";
import type { CrmSeed } from "./seed-set";

/**
 * The broker's sales desk before anyone acts in the demo (W3): the
 * F0b opportunities and quotes as CRM rows, in the six broker stages
 * (template broker-insurance). Read through F0b's types only; nothing
 * here is typed in by hand, so the data set stays the one source. Ids
 * carry a "b-" so they never meet the bank's or a demo-made row's.
 * Pure and deterministic (the demo clock is the data set's own date).
 */

/** The staff slot to the roster id of a person who holds a seat: the
 * principal broker (emp-001), the sales team manager (emp-016) and the
 * employee seat (emp-017), so every opportunity owner is someone a
 * seat signs in as. Back office keeps its own roster ids. */
export const SLOT_EMP: Readonly<Record<StaffSlot, string>> = {
  "PB-01": "emp-001", "SM-01": "emp-016", "PR-01": "emp-017",
  "PR-02": "emp-017", "PR-03": "emp-016", "AH-01": "emp-017",
  "AH-02": "emp-016", "BO-01": "emp-026", "BO-02": "emp-027",
};

export const STAGE_ID: Readonly<Record<BrokerStage, string>> = {
  lead_intake: "lead-intake", risk_assessment: "risk-assessment",
  insurer_submission: "insurer-submission",
  quote_comparison: "quote-comparison", binding: "binding",
  issued: "issued",
};

/** The CRM opportunity id of an F0b opportunity id (opp-001). */
export const crmOppId = (f0bId: string): string => `b-${f0bId}`;

const QUOTE_STATE: Readonly<Record<Quote["status"], CrmQuoteState>> = {
  draft: "draft", issued: "signed-off", shared: "sent",
  accepted: "accepted",
  declined: "rejected", expired: "expired",
};

const num = (f: bigint): number => Number(f);

function offerOf(o: Opportunity, b: BrokerBook): string {
  if (o.line === "motor") return "motor-comprehensive";
  const c = o.clientId === undefined ? undefined
    : b.clients.find((x) => x.id === o.clientId);
  if (o.facts.isCompany || c?.kind === "company") return "medical-group";
  return o.facts.riskCount > 1 ? "medical-family" : "medical-individual";
}

function lineOf(id: string, q: Quote, b: BrokerBook): CrmQuoteLine[] {
  const rec = q.options.find((x) => x.recommended) ?? q.options[0]!;
  const ins = b.insurers.find((i) => i.id === rec.insurerId);
  const lines: CrmQuoteLine[] = [{ id: `${id}-p`, offerType: "motor-" +
    "comprehensive", description: `${ins?.name ?? "Insurer"}: ${
    rec.planName}`, qtyMilli: 1000, unit: num(rec.premiumFils),
  discountBp: 0 }];
  if (q.brokerFeeFils > 0n) {
    lines.push({ id: `${id}-f`, offerType: "motor-comprehensive",
      description: "Broker fee", qtyMilli: 1000,
      unit: num(q.brokerFeeFils), discountBp: 0 });
  }
  return lines;
}

function companyOf(o: Opportunity, c: BrokerClient | undefined,
  owner: string): CrmCompany {
  return { id: c === undefined ? `b-comp-${o.id}` : `b-comp-${c.id}`,
    name: c?.name ?? o.prospectName, nameAr: "", trn: c?.trn ?? "",
    city: c?.emirate ?? "", owner, on: c?.clientSince ?? o.createdOn,
    customerId: null };
}

function contactOf(o: Opportunity, c: BrokerClient | undefined,
  owner: string, companyId: string): CrmContact {
  const p = c?.contactPerson;
  return { id: c === undefined ? `b-cont-${o.id}` : `b-cont-${c.id}`,
    name: p?.name ?? c?.name ?? o.prospectName,
    title: p?.role ?? "Client", companyId,
    email: p?.email ?? c?.email ?? "", phone: p?.phone ?? c?.phone ?? "",
    owner, on: c?.clientSince ?? o.createdOn };
}

const att = (n: number, kind: string, name: string, oppId: string,
  by: string, on: string): CrmAttachment => ({ id: `b-att-${n}`, kind,
  name, recordKind: "opportunity", recordId: oppId, by, on });

/** Days from the demo's day for refreshed tasks: mostly due soon, some
 * a few days late. */
const SPREAD = [-4, -2, -1, 0, 1, 2, 3, 5] as const;

/** A due date from the data set, brought near the demo's day: a date
 * within a week of it (either side) stays; an older or later one is
 * spread over the days around it, by the row's place. */
export function refreshed(due: string, today: string, n: number): string {
  return due >= addDays(today, -7) && due <= addDays(today, 7) ? due
    : addDays(today, SPREAD[n % SPREAD.length]!);
}

/** The seed for the book given (tests pass their own). */
export function brokerSeedOf(b: BrokerBook): CrmSeed {
  const s: { [K in keyof CrmSeed]: CrmSeed[K] extends readonly (infer R)[]
    ? R[] : never } = {
    companies: [], contacts: [], leads: [], opps: [], activities: [],
    quotes: [], renewals: [], attachments: [], events: [] };
  const evs = s.events;
  const seen = new Set<string>();
  const ev = (kind: CrmRecordKind, id: string, on: string, by: string,
    k: string, text: string): void => void evs.push({
    id: `b-ev-${String(evs.length + 1).padStart(3, "0")}`,
    recordKind: kind, recordId: id, on, by, kind: k, text });
  let a = 0;
  for (const o of b.opportunities) {
    const c = o.clientId === undefined ? undefined
      : b.clients.find((x) => x.id === o.clientId);
    const owner = SLOT_EMP[o.owner];
    const id = crmOppId(o.id);
    const co = companyOf(o, c, owner);
    const ct = contactOf(o, c, owner, co.id);
    if (!seen.has(co.id)) { seen.add(co.id); s.companies.push(co); }
    if (!seen.has(ct.id)) { seen.add(ct.id); s.contacts.push(ct); }
    const stage = STAGE_ID[o.stage];
    const issued = o.stage === "issued";
    const leadId = o.stage === "lead_intake" ? `b-lead-${o.id}` : null;
    s.opps.push({ id, name: `${o.prospectName}: ${o.note.split(" cover")[0]
      ?? o.line}`.replace(/\s+/g, " "), companyId: co.id,
    contactId: ct.id, leadId, offerType: offerOf(o, b), stage,
    value: num(o.expectedPremiumFils), closeBy: addDays(o.stageSince, 30),
    owner, on: o.createdOn, values: { emirate: (c?.emirate ?? "Dubai")
      .toLowerCase().replace(" ", "-") }, note: o.note, lostReason: "",
    closedOn: issued ? o.stageSince : null,
    termMonths: issued ? 12 : null, renewsOppId: null });
    ev("opportunity", id, o.createdOn, owner, "created", "lead-intake");
    if (stage !== "lead-intake") {
      ev("opportunity", id, o.stageSince, owner, "moved", stage);
    }
    if (leadId !== null) {
      s.leads.push({ id: leadId, name: o.prospectName,
        contactName: ct.name, email: ct.email, phone: ct.phone,
        source: o.facts.source.replace(/_/g, "-"), offerType:
          offerOf(o, b), state: "converted", owner, on: o.createdOn,
        values: {}, note: "", reason: "", companyId: co.id,
        contactId: ct.id, oppId: id } satisfies CrmLead);
    }
    const qs = b.quotes.filter((q) => q.opportunityId === o.id)
      .sort((x, y) => x.version - y.version);
    if (qs.length > 0) {
      const last = qs[qs.length - 1]!;
      const ver = (q: Quote) => ({ n: q.version, lines: lineOf(
        `b-ql-${q.id}`, q, b), validUntil: q.validUntil, by: owner,
      on: q.createdOn, note: "" });
      const quote: CrmQuote = { id: `b-${last.id}`, ref: `Q-${last.id
        .slice(3)}`, oppId: id, companyId: co.id, contactId: ct.id,
      current: ver(last), history: qs.slice(0, -1).map(ver),
      state: QUOTE_STATE[last.status], by: owner, on: last.createdOn,
      submittedBy: owner, needs: null, decidedBy: null, decidedOn: null,
      decideReason: "", sentOn: last.sharedAt?.slice(0, 10) ?? null,
      answeredOn: last.acceptedAt?.slice(0, 10) ?? null, nudges: [],
      customerId: null, invoiceDraftId: null };
      s.quotes.push(quote);
      ev("quote", quote.id, last.createdOn, owner, "created", quote.ref);
    }
    const day = o.stageSince;
    if (["insurer_submission", "quote_comparison", "binding", "issued"]
      .includes(o.stage)) {
      s.attachments.push(att(++a, "proposal-form", `Proposal form, ${
        o.prospectName}.pdf`, id, owner, day));
    }
    if (qs.length > 0 && ["quote_comparison", "binding", "issued"]
      .includes(o.stage)) {
      s.attachments.push({ ...att(0, "panel-quotation", `Quotation ${
        qs[qs.length - 1]!.id}.pdf`, id, owner, day),
      id: `b-pq-${o.id}` });
    }
    if (o.stage === "binding" || issued) {
      s.attachments.push(att(++a, "client-acceptance", `Client ` +
        `acceptance, ${o.prospectName}.pdf`, id, owner, day));
    }
    if (issued) {
      s.attachments.push(att(++a, "policy-schedule", `Policy schedule, ${
        o.prospectName}.pdf`, id, owner, day));
      const due = addDays(day, 365);
      s.renewals.push({ id: `b-ren-${o.id}`, oppId: id, dueOn: due,
        remindOn: addDays(due, -45), state: "open", owner, on: day,
        renewalOppId: null } satisfies CrmRenewal);
      ev("opportunity", id, day, owner, "won", "issued");
      ev("renewal", `b-ren-${o.id}`, day, owner, "created", due);
    } else {
      // A task falls due soon or a few days late, never months ago:
      // the data set's own dates are older than the demo clock.
      const due = refreshed(addDays(o.lastActivityOn, 2), b.today,
        s.activities.length);
      s.activities.push({ id: `b-act-${o.id}`, type: "follow-up",
        kind: "task", subject: `Follow up with ${o.prospectName}`,
        note: "", recordKind: "opportunity", recordId: id, owner,
        due,
        doneOn: null, doneBy: null, by: owner, on: o.lastActivityOn,
        origin: "hand" } satisfies CrmActivity);
    }
  }
  return s;
}
