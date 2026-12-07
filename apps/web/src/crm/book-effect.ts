import type { CrmActivity, CrmEvent, CrmLead } from "../api/contract";
import type { DemoState } from "../demo/state";
import { deskOwnerOf, giveClient, mayAssign } from "../broker-book/assign";
import { assignError, nextLogId, SHARE_ORDER, type AssignLine, type BookAction }
  from "../broker-book/state";
import { unassignedLeads } from "../broker-book/queue";
import type { EffectDef } from "../kernel/define";
import { put } from "./state-util";
import { world } from "./world";

/**
 * The desk's side of "Assign to" and "Share out evenly" (broker
 * edition, OB1). The assignment itself is kept by broker-book; this
 * step, which runs right after it, moves the desk's own rows with it so
 * every desk page agrees with the book:
 *
 *   lead         owner changes; its open tasks follow; the new owner
 *                gets the task "New lead: <name>"; when the lead is an
 *                online buyer, the client goes to the same person.
 *   opportunity  owner changes; its open tasks and renewals follow.
 *   client       its company, contact, leads, opportunities, renewals
 *                and open tasks go to the client's producer (else the
 *                account handler), so a reassigned account moves whole.
 *
 * Pure, and safe to run twice (it checks what is already there).
 */

const COMPANY = (clientId: string): string => `b-comp-${clientId}`;
const CLIENT_OF = /^b-comp-(.+)$/;

const taskOf = (lead: CrmLead, emp: string, a: { by: string; on: string },
  tag: string): CrmActivity => ({ id: `b-act-as-${tag}`, type: "follow-up",
  kind: "task", subject: `New lead: ${lead.name}`,
  note: "Given to you by the sales team manager.", recordKind: "lead",
  recordId: lead.id, owner: emp, due: a.on, doneOn: null, doneBy: null,
  by: a.by, on: a.on, origin: "hand" });

const eventOf = (kind: CrmEvent["recordKind"], id: string, on: string,
  by: string, text: string, tag: string): CrmEvent => ({
  id: `b-ev-as-${tag}`, recordKind: kind, recordId: id, on, by,
  kind: "assigned", text });

/** Move the open tasks that sit on the given records to `emp`. */
function moveTasks(s: DemoState, kinds: Map<string, string>, emp: string):
  DemoState {
  const w = world(s.crm);
  let acts = s.crm.activities;
  for (const x of w.activities) {
    if (x.doneOn !== null || x.owner === emp) continue;
    if (kinds.get(x.recordId) !== x.recordKind) continue;
    acts = put(acts, { ...x, owner: emp });
  }
  return acts === s.crm.activities ? s
    : { ...s, crm: { ...s.crm, activities: acts } };
}

/** Everything of a client on the desk goes to `emp`. */
export function moveClientRows(s: DemoState, clientId: string, emp: string):
  DemoState {
  if (emp === "") return s;
  const w = world(s.crm);
  const comp = COMPANY(clientId);
  const ids = new Map<string, string>();
  let c = s.crm;
  const company = w.companies.find((x) => x.id === comp);
  if (company !== undefined) {
    ids.set(comp, "company");
    c = { ...c, companies: put(c.companies, { ...company, owner: emp }) };
  }
  for (const x of w.contacts.filter((y) => y.companyId === comp)) {
    ids.set(x.id, "contact");
    c = { ...c, contacts: put(c.contacts, { ...x, owner: emp }) };
  }
  for (const x of w.leads.filter((y) => y.companyId === comp)) {
    ids.set(x.id, "lead");
    c = { ...c, leads: put(c.leads, { ...x, owner: emp }) };
  }
  const opps = w.opps.filter((y) => y.companyId === comp);
  for (const x of opps) {
    ids.set(x.id, "opportunity");
    c = { ...c, opps: put(c.opps, { ...x, owner: emp }) };
  }
  const oppIds = new Set(opps.map((x) => x.id));
  for (const x of w.renewals.filter((y) => oppIds.has(y.oppId))) {
    ids.set(x.id, "renewal");
    c = { ...c, renewals: put(c.renewals, { ...x, owner: emp }) };
  }
  for (const x of w.quotes.filter((y) => oppIds.has(y.oppId))) {
    ids.set(x.id, "quote");
  }
  return moveTasks({ ...s, crm: c }, ids, emp);
}

/** Give one lead to `emp` on the desk (and its client, if it has one). */
export function giveLead(s: DemoState, leadId: string, emp: string,
  by: string, on: string, tag: string): DemoState {
  const lead = world(s.crm).leads.find((l) => l.id === leadId);
  if (lead === undefined) return s;
  let n = { ...s, crm: { ...s.crm, leads: put(s.crm.leads,
    { ...lead, owner: emp }),
  events: put(s.crm.events, eventOf("lead", leadId, on, by,
    "Given to a salesperson", `${tag}-l`)) } };
  n = moveTasks(n, new Map([[leadId, "lead"]]), emp);
  if (lead.state !== "converted" && lead.state !== "disqualified") {
    n = { ...n, crm: { ...n.crm, activities: put(n.crm.activities,
      taskOf(lead, emp, { by, on }, tag)) } };
  }
  const cid = CLIENT_OF.exec(lead.companyId ?? "")?.[1];
  if (cid !== undefined) {
    n = { ...n, brokerBook: giveClient(n.brokerBook, cid, [emp]) };
    n = moveClientRows(n, cid, emp);
  }
  return n;
}

/** The new state of a "Share out evenly": every unowned lead, oldest
 * first, to the next salesperson in the fixed order. */
export function shareOut(s: DemoState, by: string, on: string):
  DemoState {
  const queue = unassignedLeads(world(s.crm).leads);
  let n = s;
  let cursor = s.brokerBook.cursor;
  for (const lead of queue) {
    const emp = SHARE_ORDER[cursor % SHARE_ORDER.length]!;
    cursor += 1;
    const line: AssignLine = { id: nextLogId(n.brokerBook),
      kind: "lead", recordId: lead.id, label: lead.name, to: emp,
      alsoTo: null, by, on, reason: "Shared out evenly", how: "share" };
    n = { ...n, brokerBook: { ...n.brokerBook,
      log: [...n.brokerBook.log, line] } };
    n = giveLead(n, lead.id, emp, by, on, line.id);
  }
  return { ...n, brokerBook: { ...n.brokerBook, cursor } };
}

function run(prev: DemoState, next: DemoState, a: BookAction):
  DemoState {
  if (a.type === "book-share-out") {
    return mayAssign(next) ? shareOut(next, a.by, a.on) : next;
  }
  // The book's reducer refused it: nothing was logged, so move nothing.
  if (next.brokerBook.log.length === prev.brokerBook.log.length ||
    !mayAssign(next) || assignError(a) !== null) return next;
  const tag = next.brokerBook.log[next.brokerBook.log.length - 1]!.id;
  if (a.kind === "lead") {
    return giveLead(next, a.recordId, a.to, a.by, a.on, tag);
  }
  if (a.kind === "client") {
    const st = next.brokerBook.clients[a.recordId];
    return st === undefined ? next
      : moveClientRows(next, a.recordId, deskOwnerOf(st));
  }
  const opp = world(next.crm).opps.find((o) => o.id === a.recordId);
  if (opp === undefined) return next;
  let n = { ...next, crm: { ...next.crm, opps: put(next.crm.opps,
    { ...opp, owner: a.to }) } };
  n = moveTasks(n, new Map([[opp.id, "opportunity"]]), a.to);
  const rs = world(n.crm).renewals.filter((r) => r.oppId === opp.id);
  return { ...n, crm: { ...n.crm, renewals: rs.reduce((xs, r) =>
    put(xs, { ...r, owner: a.to }), n.crm.renewals) } };
}

export const BOOK_EFFECT: EffectDef = {
  id: "crm-book", types: ["book-assign", "book-share-out"],
  run: (prev, next, a) => run(prev, next, a as BookAction),
};
