import type {
  HomeNotice, HomeNotification, HomeTask,
} from "../../demo/data/home-types";
import { addDays, daysBetween as diffDays } from "@payroll/engine";
import { formatDate } from "../../i18n/format";
import type { Facts } from "./facts";
import { N } from "./words";

/** "26 October 2026", through the app's one date formatter. */
const longDate = (iso: string): string => formatDate(iso, "en");

/**
 * The broker's own tasks, bell and notices (B1). The bank's lists come
 * from the bank fixture ("sign off a requisition", "October salary
 * date"); a broker company reads these instead, built from the broker
 * book and the modules' live stores (see facts.ts). One list of work
 * items per seat feeds the To-do and, for the urgent ones, the bell, so
 * the two agree. Pure: nothing here reads a clock, a screen or the
 * bank's data. Titles hold counts, never an amount.
 *
 * Every item names an area; `link` turns it into the address of a page
 * the seat may open, or null, and an item with no page is left out, so
 * nothing in the lists is a dead click.
 */

export type InboxSeat =
  "gm" | "manager" | "handler" | "back-office" | "hr" | "it";

/** The seat of a signed-in role: the employee seat with the finance
 * officer or accountant grant is the back office. */
export function inboxSeatOf(state: { role: string;
  seatGrants: readonly string[] }): InboxSeat {
  if (state.role === "gm") return "gm";
  if (state.role === "manager") return "manager";
  if (state.role === "hr") return "hr";
  if (state.role === "it") return "it";
  return state.seatGrants.some((g) => g === "finance_officer" ||
    g === "accountant") ? "back-office" : "handler";
}

type Urgency = HomeTask["urgency"];

interface Item {
  key: string;
  title: string;
  detail: string;
  /** The area id of the page the item opens (nav/areas). */
  area: string;
  urgency: Urgency;
  /** On the bell too, at this level; absent for the To-do alone. */
  bell?: HomeNotification["level"];
}

/** The fictional producer the demo has starting on Sunday. */
const NEW_PRODUCER = "Samir Qureshi";

/** A Sunday: 4 Jan 2026. */
const A_SUNDAY = "2026-01-04";

/** The next Sunday after `today` (a Sunday today means the one after),
 * worked from dates alone. */
export function nextSunday(today: string): string {
  const w = ((diffDays(A_SUNDAY, today) % 7) + 7) % 7;
  return addDays(today, 7 - w);
}

function renewals(f: Facts): Item[] {
  return f.windows.d15 === 0 ? [] : [{ key: "renew-15",
    title: `${N(f.windows.d15, "renewal", "renewals")} due in 15 days`,
    detail: "In-force policies ending within 15 days. Open Renewals.",
    area: "broker-renewals.list", urgency: "soon", bell: "warning" }];
}

function overdue(f: Facts, mine = false): Item[] {
  const o = mine ? f.owedMine : f.owed;
  return o.invoices === 0 ? [] : [{ key: mine ? "overdue-mine" : "overdue",
    title: `Chase overdue premiums: ${N(o.clients, "client", "clients")}`,
    detail: `${N(o.invoices, "invoice", "invoices")} past the due date. ` +
      "Open Overdue premiums.",
    area: "bkprem.pastdue", urgency: "overdue", bell: "warning" }];
}

function expiring(f: Facts, mine: boolean): Item[] {
  const e = mine ? f.expiryMine : f.expiry;
  const n = e.soon + e.expired;
  return n === 0 ? [] : [{ key: mine ? "expiry-mine" : "expiry",
    title: `${N(n, "document", "documents")} expiring or expired`,
    detail: `${e.soon} within 30 days, ${e.expired} expired. Open ` +
      "Client documents expiring.",
    area: "broker-expiry.list", urgency: e.expired > 0 ? "overdue"
      : "soon" }];
}

function claimsLate(f: Facts): Item[] {
  const n = f.motorLate + f.medicalLate;
  return n === 0 ? [] : [{ key: "claims-late",
    title: `${N(n, "claim is", "claims are")} past the insurer ` +
      "follow-up target",
    detail: `${f.motorLate} motor, ${f.medicalLate} medical. Open the ` +
      "claims board.",
    area: "broker-claimdesk.board", urgency: "overdue", bell: "warning" }];
}

function commission(f: Facts, verb: string): Item[] {
  const c = f.commission;
  return c.unsigned === 0 ? [] : [{ key: "commission",
    title: `${verb} commission: ${N(c.mismatches, "mismatch", "mismatches")}`,
    detail: `${N(c.withMismatch, "insurer statement", "insurer statements")}` +
      ` to resolve, ${c.readyToSign} ready ${verb === "Sign off"
        ? "to sign off" : "for the principal broker to sign off"}. ` +
      "Open Statements.",
    area: "broker-commission.statements", urgency: "soon",
    bell: "action" }];
}

function place(f: Facts, mine: boolean): Item[] {
  const n = (mine ? f.quotesMine : f.quotes).toPlace;
  return n === 0 ? [] : [{ key: mine ? "place-mine" : "place",
    title: `Place the cover: ${N(n, "quotation", "quotations")} accepted ` +
      "by the client",
    detail: "The client has accepted; the producer places the cover with " +
      "the insurer. Open Quotations.",
    area: "broker-quotes.list", urgency: "soon", bell: "action" }];
}

function pastDay(f: Facts): Item[] {
  const n = f.quotes.pastDay;
  return n === 0 ? [] : [{ key: "quote-past",
    title: `${N(n, "quotation is", "quotations are")} past the valid-until ` +
      "day",
    detail: "Make a new version or let them expire. Open Quotations.",
    area: "broker-quotes.list", urgency: "later" }];
}

function atRisk(f: Facts): Item[] {
  return f.atRisk === 0 ? [] : [{ key: "at-risk",
    title: `${N(f.atRisk, "renewal", "renewals")} ending within 30 days ` +
      "with no quote yet",
    detail: "At risk of lapsing without a renewal. Open Renewals.",
    area: "broker-renewals.list", urgency: "soon", bell: "warning" }];
}

function endorse(f: Facts, who: "handler" | "back-office"): Item[] {
  const n = who === "handler"
    ? f.endorsements.handler + f.bookEndorsed.handler
    : f.endorsements.backOffice + f.bookEndorsed.backOffice;
  if (n === 0) return [];
  return who === "handler" ? [{ key: "endorse-handler",
    title: `Group medical change for you: ${N(n, "endorsement",
      "endorsements")}`,
    detail: "Waiting for the account handler. Open Group medical.",
    area: "broker-group-medical.companies", urgency: "soon",
    bell: "action" }] : [{ key: "endorse-office",
    title: `Invoice the group medical ${N(n, "endorsement",
      "endorsements")}`,
    detail: "Added or removed members change the premium. Open Group " +
      "medical.",
    area: "broker-group-medical.companies", urgency: "soon",
    bell: "action" }];
}

/** The id prefix of a "New lead" row on the To-do. */
const NEW_LEAD_ROW = "brk-task:handler:lead-";

/** Is this To-do row a lead the manager just gave the person? */
export const isNewLeadRow = (id: string): boolean =>
  id.startsWith(NEW_LEAD_ROW);

/** The leads the manager gave this person: one row each. */
function newLeads(f: Facts): Item[] {
  return f.newLeadTasks.map((l) => ({ key: `lead-${l.id}`,
    title: `New lead: ${l.name}`,
    detail: "Given to you by the sales team manager. Open Leads.",
    area: "crm.leads", urgency: "soon" as const, bell: "action" as const }));
}

function replies(f: Facts): Item[] {
  return f.messagesMine === 0 ? [] : [{ key: "replies",
    title: `${N(f.messagesMine, "client is", "clients are")} waiting for ` +
      "a reply",
    detail: "The client wrote last. Open the client inbox (a demo " +
      "channel).",
    area: "broker-comms.inbox", urgency: "soon", bell: "info" }];
}

function openClaimsMine(f: Facts): Item[] {
  return f.openMine === 0 ? [] : [{ key: "claims-mine",
    title: `${N(f.openMine, "open claim", "open claims")} for your clients`,
    detail: "Motor and medical, not yet closed. Open Motor claims.",
    area: "broker-motorclaims.list", urgency: "later" }];
}

function links(f: Facts): Item[] {
  return f.links === 0 ? [] : [{ key: "links",
    title: `${N(f.links, "payment link", "payment links")} sent, not yet ` +
      "paid",
    detail: "Demo links: sent or opened, not yet paid. Open Premiums.",
    area: "bkprem.premiums", urgency: "later" }];
}

const leave = (): Item => ({ key: "leave",
  title: "Leave request from an account handler",
  detail: "Waiting for a decision. Open the leave requests.",
  area: "time.requests", urgency: "soon", bell: "action" });

const joiner = (on: string, detail: string, area: string): Item => ({
  key: "joiner", title: `New producer starting on Sunday: ${NEW_PRODUCER}`,
  detail: `${detail} (${longDate(on)}).`, area, urgency: "soon",
  bell: "info" });

function itemsFor(seat: InboxSeat, f: Facts): Item[] {
  const sun = nextSunday(f.today);
  switch (seat) {
    case "gm": return [...overdue(f), ...expiring(f, false),
      ...claimsLate(f), ...commission(f,
      "Sign off"), ...renewals(f), joiner(sun, "Joins the motor " +
      "team. Check the joining checklist", "people.joiners")];
    case "manager": return [...place(f, false), ...atRisk(f), ...pastDay(f),
      ...claimsLate(f), leave()];
    case "handler": return [...newLeads(f), ...place(f, true),
      ...expiring(f, true),
      ...replies(f),
      ...endorse(f, "handler"), ...openClaimsMine(f)];
    case "back-office": return [...endorse(f, "back-office"),
      ...commission(f, "Resolve"), ...overdue(f), ...links(f)];
    case "hr": return [leave(), joiner(sun, "Joins the motor team. " +
      "Complete the joining checklist", "people.joiners")];
    default: return [{ key: "joiner",
      title: `Set up access for the new producer: ${NEW_PRODUCER}`,
      detail: `Starts on Sunday (${longDate(sun)}). Open Access ` +
        "requests.",
      area: "setup.access-requests", urgency: "soon", bell: "info" }];
  }
}

const DUE_TEXT: Record<Urgency, string> = { overdue: "Overdue",
  soon: "This week", later: "Later", none: "No due date" };

export interface BrokerInboxIn {
  seat: InboxSeat;
  facts: Facts;
  /** The person the rows are for (their employee id). */
  me: string;
  /** The page of an area for this seat, or null when it may not open
   * it: the item is then left out. */
  link(area: string): string | null;
}

export interface BrokerInbox {
  tasks: HomeTask[];
  notes: HomeNotification[];
}

/** The seat's To-do rows and bell notes, urgent first. */
export function brokerInbox(i: BrokerInboxIn): BrokerInbox {
  const day = { iso: i.facts.today, display: longDate(i.facts.today) };
  const open = itemsFor(i.seat, i.facts).map((x) => ({ x,
    href: i.link(x.area) })).filter((r) => r.href !== null);
  const tasks = open.map(({ x, href }): HomeTask => ({
    id: `brk-task:${i.seat}:${x.key}`, assigneeId: i.me, title: x.title,
    detail: x.detail, dueOn: day, dueText: DUE_TEXT[x.urgency],
    urgency: x.urgency, priority: x.urgency === "overdue" ? "high"
      : "normal", status: "open", completedOn: null,
    source: { kind: "document", id: `${i.seat}:${x.key}` },
    subjectEmployeeId: null, target: href! }));
  const notes = open.filter((r) => r.x.bell !== undefined)
    .map(({ x, href }): HomeNotification => ({
      id: `brk-note:${i.seat}:${x.key}`, assigneeId: i.me,
      createdOn: day, agoText: "Today", level: x.bell!, title: x.title,
      body: x.detail, read: false,
      source: { kind: "broker", id: `${i.seat}:${x.key}` },
      target: href!, }));
  return { tasks, notes };
}

// ------------------------------------------------------------- notices

export interface BrokerNotice {
  notice: HomeNotice;
  /** The page it names, or null when it has none. */
  href: string | null;
}

interface NoticeIn {
  id: string;
  title: string;
  body: string;
  category: HomeNotice["category"];
  area: string | null;
  pinned: boolean;
  /** Days before today it was posted. */
  ago: number;
}

const NOTICES = (f: Facts): NoticeIn[] => [
  { id: "brk-n-renewals", title: "Renewals due in the next 15 days",
    body: `${N(f.windowsMine.d15, "policy ends", "policies end")} within 15 ` +
      "days. The producer works these first: call the client, then " +
      "start the renewal quotation.",
    category: "people", area: "broker-renewals.list", pinned: true,
    ago: 1 },
  { id: "brk-n-statements", title: "Insurer statements: reconcile first",
    body: "Check each insurer statement against our commission records " +
      "and clear the mismatches before the principal broker signs off.",
    category: "pay", area: "broker-commission.statements", pinned: true,
    ago: 2 },
  { id: "brk-n-joiner", title: `Welcome ${NEW_PRODUCER}`,
    body: `${NEW_PRODUCER} joins as a motor producer on Sunday at the ` +
      "Dubai head office. Please say hello.",
    category: "people", area: "people.joiners", pinned: false, ago: 3 },
  { id: "brk-n-claims", title: "Claims: chase the insurer on time",
    body: "Each insurer has its own follow-up target. Claims past it show " +
      "on the claims board.",
    category: "safety", area: "broker-claimdesk.board", pinned: false,
    ago: 4 },
];

/** The company notices of a broker company: the same for every seat,
 * each opening the page it names where the seat may open it. */
export function brokerNotices(i: { facts: Facts;
  link(area: string): string | null; hrId: string; gmId: string;
  hrName: string; gmName: string }): BrokerNotice[] {
  return NOTICES(i.facts).map((n, k) => {
    const byHr = k % 2 === 0;
    const on = addDays(i.facts.today, -n.ago);
    const notice: HomeNotice = { id: n.id, title: n.title, body: n.body,
      category: n.category, postedOn: { iso: on, display: longDate(on) },
      postedBy: byHr ? { employeeId: i.hrId, name: i.hrName }
        : { employeeId: i.gmId, name: i.gmName },
      pinned: n.pinned, expiresOn: null, audience: "all",
      audienceText: "Everyone", target: null };
    return { notice, href: n.area === null ? null : i.link(n.area) };
  });
}
