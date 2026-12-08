import {
  oppScope,
  type OppIn,
  type OppPatch,
  type OppPort,
  type LeadIn,
  type OppScope,
  type TaskIn,
} from "../kernel/opp-port";
import type { CrmActivity, CrmCompany, CrmContact, CrmLead,
  CrmOpportunity } from "../api/contract";
import { put } from "./state-util";
import type { CrmAction, OppInput } from "./actions";
import { reduceCrm, type CrmHost } from "./state";
import { peek } from "./state-util";
import { resolveTemplate } from "./templates";
import { world } from "./world";

/**
 * The pipeline's side of the opportunity port (kernel/opp-port.ts). It
 * reads and writes the state in scope, through the same reducer the
 * screens use, so a connector run and a screen make the same record.
 * With no state in scope every read is empty and every write is null
 * or false. Installed by module.ts, which has no store: the state comes
 * from the scope the caller opened.
 */
const hostOf = (b: OppScope): CrmHost => b.state as CrmHost;

/** Puts `next` in scope when it changed; true when it did. */
function commit(b: OppScope, prev: CrmHost, next: CrmHost): boolean {
  if (next === prev) return false;
  b.state = next;
  return true;
}

export const oppPortOfPipeline: OppPort = {
  opportunities() {
    const b = oppScope();
    if (b === null) return [];
    const s = hostOf(b);
    return world(s.crm).opps.map((o) => ({ id: o.id, name: o.name,
      stage: o.stage, amountFils: o.value, closeBy: o.closeBy,
      expectedMonth: o.closeBy.slice(0, 7), owner: o.owner }));
  },

  stages() {
    const b = oppScope();
    if (b === null) return [];
    return resolveTemplate(hostOf(b).crm).stages.map((x) => ({ id: x.id,
      kind: x.kind, probability: x.probability, label: x.label }));
  },

  href: (id) => `#/crm/opportunities/${id}`,

  addOpportunity(i: OppIn) {
    const b = oppScope();
    if (b === null) return null;
    const s = hostOf(b);
    const tpl = resolveTemplate(s.crm);
    const first = tpl.stages.find((x) => x.kind === "open");
    if (first === undefined) return null;
    const id = peek(s.crm, "opp");
    let cur: CrmHost = s;
    const step = (a: CrmAction): boolean => {
      const next = reduceCrm(cur, a);
      if (next === cur) return false;
      cur = next;
      return true;
    };
    // The company and its contact, when the caller names them.
    const companyId = i.company === undefined ? null
      : peek(cur.crm, "company");
    const contactId = i.contact === undefined ? null
      : peek(cur.crm, "contact");
    if (i.company !== undefined && !step({ type: "crm-company-save",
      by: i.owner, on: i.on, company: { id: "", name: i.company.name,
        nameAr: "", trn: "", city: i.company.city } })) return null;
    if (i.contact !== undefined && !step({ type: "crm-contact-save",
      by: i.owner, on: i.on, contact: { id: "", name: i.contact.name,
        title: i.contact.title, companyId, email: i.contact.email,
        phone: i.contact.phone } })) return null;
    const offer = i.offerType !== undefined &&
      tpl.offerTypes.some((x) => x.id === i.offerType) ? i.offerType
      : tpl.offerTypes[0]?.id ?? "";
    const input: OppInput = { id: "", name: i.name, companyId,
      contactId, offerType: offer, value: i.amountFils,
      closeBy: i.closeBy, values: i.emirate !== undefined &&
        tpl.fields.some((f) => f.key === "emirate")
        ? { emirate: i.emirate } : {}, note: i.note ?? i.externalId,
      termMonths: null };
    // The reducer records one person on a create: the owner.
    if (!step({ type: "crm-opp-save", opp: input, by: i.owner,
      on: i.on })) return null;
    if (i.task !== undefined) {
      step({ type: "crm-activity-add", by: i.owner, on: i.on,
        activity: { type: "follow-up", kind: "task",
          subject: i.task.subject, note: i.task.note,
          recordKind: "opportunity", recordId: id, owner: i.owner,
          due: i.task.due } });
    }
    commit(b, s, cur);
    if (i.stage === first.id) return { id, stage: first.id };
    const moved = reduceCrm(cur, { type: "crm-opp-move", id,
      stage: i.stage, lostReason: "", by: i.owner, on: i.on });
    if (commit(b, cur, moved)) return { id, stage: i.stage };
    return { id, stage: first.id };
  },

  updateOpportunity(id: string, patch: OppPatch, by: string, on: string) {
    const b = oppScope();
    if (b === null) return false;
    const s = hostOf(b);
    const base = world(s.crm).opps.find((o) => o.id === id);
    if (base === undefined) return false;
    const input: OppInput = { id: base.id, name: patch.name ?? base.name,
      companyId: base.companyId, contactId: base.contactId,
      offerType: base.offerType, values: base.values,
      value: patch.amountFils ?? base.value,
      closeBy: patch.closeBy ?? base.closeBy, note: base.note,
      termMonths: base.termMonths };
    return commit(b, s, reduceCrm(s, { type: "crm-opp-save", opp: input,
      by, on }));
  },

  moveOpportunity(id: string, stage: string, by: string, on: string) {
    const b = oppScope();
    if (b === null) return false;
    const s = hostOf(b);
    return commit(b, s, reduceCrm(s, { type: "crm-opp-move", id, stage,
      lostReason: "", by, on }));
  },
  addTask(i: TaskIn) {
    const b = oppScope();
    if (b === null) return false;
    const s = hostOf(b);
    const known = world(s.crm).companies.find((c) =>
      c.name.toLowerCase() === i.company.name.toLowerCase());
    let cur: CrmHost = s;
    const id = known?.id ?? peek(s.crm, "company");
    if (known === undefined) {
      cur = reduceCrm(cur, { type: "crm-company-save", by: i.owner,
        on: i.on, company: { id: "", name: i.company.name, nameAr: "",
          trn: "", city: i.company.city } });
      if (cur === s) return false;
    }
    const next = reduceCrm(cur, { type: "crm-activity-add", by: i.owner,
      on: i.on, activity: { type: "follow-up", kind: "task",
        subject: i.subject, note: i.note, recordKind: "company",
        recordId: id, owner: i.owner, due: i.due } });
    return commit(b, s, next);
  },
  addLead(i: LeadIn) {
    const b = oppScope();
    if (b === null) return null;
    const s = hostOf(b);
    const leadId = `b-lead-${i.key}`;
    const oppId = `b-opp-${i.key}`;
    if (s.crm.leads.some((l) => l.id === leadId)) return null;
    const first = resolveTemplate(s.crm).stages.find((x) =>
      x.kind === "open");
    if (first === undefined) return null;
    const known = s.crm.companies.some((c) => c.id === i.companyId) ||
      world(s.crm).companies.some((c) => c.id === i.companyId);
    const company: CrmCompany = { id: i.companyId, name: i.company.name,
      nameAr: "", trn: "", city: i.company.city, owner: "", on: i.on,
      customerId: null };
    const contact: CrmContact = { id: `b-cont-${i.key}`,
      name: i.contact.name, title: i.contact.title,
      companyId: i.companyId, email: i.contact.email,
      phone: i.contact.phone, owner: "", on: i.on };
    const lead: CrmLead = { id: leadId, name: i.name,
      contactName: i.contact.name, email: i.contact.email,
      phone: i.contact.phone, source: "online-quote",
      offerType: i.offerType, state: "working", owner: "", on: i.on,
      values: { emirate: i.emirate }, note: i.note, reason: "",
      companyId: i.companyId, contactId: contact.id, oppId };
    const opp: CrmOpportunity = { id: oppId, name: i.name,
      companyId: i.companyId, contactId: contact.id, leadId,
      offerType: i.offerType, stage: first.id, value: i.valueFils,
      closeBy: i.closeBy, owner: "", on: i.on,
      values: { emirate: i.emirate }, note: i.note, lostReason: "",
      closedOn: null, termMonths: 12, renewsOppId: null };
    const task: CrmActivity = { id: `b-act-${i.key}`, type: "follow-up",
      kind: "task", subject: i.task.subject, note: i.task.note,
      recordKind: "lead", recordId: leadId, owner: "",
      due: i.task.due, doneOn: null, doneBy: null, by: i.by, on: i.on,
      origin: "hand" };
    const c = s.crm;
    b.state = { ...s, crm: { ...c,
      companies: known ? c.companies : put(c.companies, company),
      contacts: put(c.contacts, contact), leads: put(c.leads, lead),
      opps: put(c.opps, opp), activities: put(c.activities, task),
      events: put(c.events, { id: `b-ev-${i.key}`, recordKind: "lead",
        recordId: leadId, on: i.on, by: i.by, kind: "created",
        text: "Property request received on the public page" }) } };
    return { leadId, oppId };
  },
  takeState(state) {
    const st = state as { crm: unknown };
    return { crm: st.crm };
  },
};
