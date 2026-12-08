import { fils, type Fils } from "@payroll/engine";
import type {
  BrokerBook, BrokerClient, BrokerMessage, Channel, Claim, ClientDocument,
  ConsentPurpose, ConsentRecord, Fleet, GroupMember, Household, Policy,
  PolicyKind, PremiumInvoice, Quote, Vehicle,
} from "./source";
import { IN_FORCE } from "./source";
import { NO_PREM, pastDueRows, type Books, type InvoiceView } from
  "../broker-premiums/world";
import type { BkPrem } from "../broker-premiums/state";
import { snapshotOf } from "../broker-compliance/store";
import type { ConsentNote } from "../broker-compliance/model";
import type { SentMessage } from "../broker-comms/state";
import { allRows, threadOf, type TimelineRow }
  from "../broker-comms/timeline";

/** Cover is in force: live, or live and due for renewal. */
export const inForce = (p: Policy): boolean => IN_FORCE.includes(p.status);

/**
 * Client 360 (broker edition, W1): pure selectors over the broker book.
 * No React, no clock (the book's own today is the as-of day), no state.
 * A client is a person or a company; a person in a household is read
 * together with the household, so the head's family cover shows on the
 * spouse's and the children's pages too.
 */

export type Line = "motor" | "medical" | "home";

const DAY = 86_400_000;
const dayNumber = (iso: string): number =>
  Math.round(Date.parse(`${iso}T00:00:00Z`) / DAY);
/** Whole days from `a` to `b` (positive when `b` is later). */
export const daysBetween = (a: string, b: string): number =>
  dayNumber(b) - dayNumber(a);

/** How soon a live policy's end counts as "renewal due". */
export const RENEWAL_WINDOW_DAYS = 90;

export const lineOf = (k: PolicyKind): Line =>
  k === "motor_comprehensive" || k === "motor_third_party"
    ? "motor" : k === "home" ? "home" : "medical";

// ----------------------------------------------------------------- scope

/** The clients read together with `c`: its household, else itself. */
export function scopeOf(b: BrokerBook, c: BrokerClient): BrokerClient[] {
  if (c.householdId === undefined) return [c];
  return b.clients.filter((x) => x.householdId === c.householdId);
}

const idsOf = (xs: readonly BrokerClient[]): Set<string> =>
  new Set(xs.map((x) => x.id));

/** Policies held by, or covering, anyone in the scope. */
export function policiesOf(b: BrokerBook, scope: ReadonlySet<string>)
  : Policy[] {
  return b.policies.filter((p) => scope.has(p.clientId) ||
    p.coveredClientIds.some((id) => scope.has(id)));
}

const STATUS_ORDER: Record<Policy["status"], number> =
  { live: 0, "renewal-due": 1, issued: 2, "cover-confirmed": 3,
    placing: 4, lapsed: 5, renewed: 6, cancelled: 7 };

export const byStatusThenEnd = (a: Policy, b: Policy): number =>
  STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
  a.end.localeCompare(b.end);

// -------------------------------------------------------------- past due

export interface PastDueLine {
  invoice: PremiumInvoice;
  paid: Fils;
  outstanding: Fils;
  daysLate: number;
}
export interface PastDue { total: Fils; lines: PastDueLine[] }

/**
 * What is overdue for the clients in scope: the one past-due rule of
 * the premium books (broker-premiums `pastDueRows`), so this page shows
 * the same figure as Home, Insights and the past-due list.
 */
export function pastDueOf(b: BrokerBook, scope: ReadonlySet<string>,
  own: BkPrem = NO_PREM): PastDue | null {
  const lines: PastDueLine[] = [];
  let total = 0n;
  for (const row of pastDueRows(b, own)) {
    if (!scope.has(row.clientId)) continue;
    const invoice = b.invoices.find((i) => i.id === row.invoiceId);
    if (invoice === undefined) continue;
    const paid = b.payments.filter((p) => p.invoiceId === invoice.id)
      .reduce((s, p) => s + p.amountFils, 0n);
    total += row.owed;
    lines.push({ invoice, paid: fils(paid), outstanding: row.owed,
      daysLate: row.daysLate });
  }
  lines.sort((x, y) => y.daysLate - x.daysLate);
  return lines.length === 0 ? null : { total: fils(total), lines };
}

// ------------------------------------------------------------- invoices

/**
 * The premium invoices and credit notes of the clients in scope, read
 * from the premium books themselves (broker-premiums `booksOfState`):
 * the seed invoices, the endorsement charges and credits raised in the
 * story and the policies issued in Bind and issue. One list, so this
 * page and the premium book never disagree on count or numbers.
 * Payments are the books' own (no receipt overlay is added here).
 */
export const invoicesOfScope = (books: Books,
  scope: ReadonlySet<string>): InvoiceView[] =>
  books.invoices.filter((v) => scope.has(v.inv.clientId));

// ------------------------------------------------------------ cross-sell

export interface CrossSell {
  has: "motor" | "medical";
  missing: "motor" | "medical";
}

/** Motor without medical, and the reverse, over live policies only. */
export function crossSellOf(policies: readonly Policy[]): CrossSell[] {
  const live = policies.filter(inForce)
    .map((p) => lineOf(p.kind));
  const motor = live.includes("motor");
  const medical = live.includes("medical");
  if (motor && !medical) return [{ has: "motor", missing: "medical" }];
  if (medical && !motor) return [{ has: "medical", missing: "motor" }];
  return [];
}

// --------------------------------------------------------------- consent

export interface ConsentState {
  purpose: ConsentPurpose;
  /** The answer in force for the purpose (null: never asked). */
  record: { granted: boolean; at: string; channel: ConsentRecord["channel"] }
    | null;
}

export const CONSENT_PURPOSES: readonly ConsentPurpose[] =
  ["marketing", "call_recording", "data_sharing"];

/** Reads the one consent store (the data set's answers, with the ones
 * recorded in this session), the same one the consent page writes. */
export function consentsOf(b: BrokerBook, clientId: string,
  added: readonly ConsentNote[] = []): ConsentState[] {
  const snap = snapshotOf(b, added, clientId);
  return CONSENT_PURPOSES.map((purpose) => {
    const st = snap[purpose];
    return { purpose, record: st.status === "none" || st.at === null
      || st.channel === null ? null
      : { granted: st.status === "given", at: st.at,
        channel: st.channel } };
  });
}

// -------------------------------------------------------------- the list

export interface ClientRow {
  client: BrokerClient;
  lines: Line[];
  livePolicies: number;
  /** Soonest end day among live policies; null when none is live. */
  nextEnd: string | null;
  renewalDue: boolean;
  pastDue: Fils | null;
}

export function clientRows(b: BrokerBook, own: BkPrem = NO_PREM)
  : ClientRow[] {
  return b.clients.map((client) => {
    const scope = scopeOf(b, client);
    const ids = idsOf(scope);
    const live = policiesOf(b, ids).filter(inForce);
    const ends = live.map((p) => p.end).sort();
    const nextEnd = ends[0] ?? null;
    const lines = (["motor", "medical", "home"] as const)
      .filter((l) => live.some((p) => lineOf(p.kind) === l));
    const due = nextEnd !== null &&
      daysBetween(b.today, nextEnd) <= RENEWAL_WINDOW_DAYS;
    const pd = pastDueOf(b, ids, own);
    return { client, lines, livePolicies: live.length, nextEnd,
      renewalDue: due, pastDue: pd === null ? null : pd.total };
  });
}

export interface ListFilter {
  text: string;
  line: Line | "all";
  producer: string | "all";
  renewalDue: boolean;
  pastDue: boolean;
}

export const NO_FILTER: ListFilter = { text: "", line: "all",
  producer: "all", renewalDue: false, pastDue: false };

export function filterRows(rows: readonly ClientRow[], f: ListFilter)
  : ClientRow[] {
  const q = f.text.trim().toLowerCase();
  const hay = (c: BrokerClient): string =>
    `${c.name} ${c.id} ${c.phone} ${c.email}`.toLowerCase();
  return rows.filter((r) =>
    (q === "" || hay(r.client).includes(q)) &&
    (f.line === "all" || r.lines.includes(f.line)) &&
    (f.producer === "all" || r.client.producer === f.producer) &&
    (!f.renewalDue || r.renewalDue) && (!f.pastDue || r.pastDue !== null));
}

export const producersOf = (b: BrokerBook): string[] =>
  [...new Set(b.clients.map((c) => c.producer))].sort();

// ------------------------------------------------------------ the profile

export interface HouseholdTree {
  household: Household;
  head: BrokerClient | null;
  spouse: BrokerClient | null;
  children: BrokerClient[];
  /** Named beneficiaries of the head's personal accident benefit. */
  beneficiaries: BrokerClient[];
}

export interface CompanyTree {
  contact: BrokerClient["contactPerson"] | null;
  fleets: { fleet: Fleet; vehicles: Vehicle[] }[];
  /** Staff covered under the company's group medical policies. */
  covered: GroupMember[];
}

export interface Profile {
  client: BrokerClient;
  household: HouseholdTree | null;
  company: CompanyTree | null;
  vehicles: Vehicle[];
  policies: Policy[];
  claims: Claim[];
  quotes: Quote[];
  messages: TimelineRow[];
  messageCount: number;
  consents: ConsentState[];
  documents: ClientDocument[];
  pastDue: PastDue | null;
  crossSell: CrossSell[];
}

/** How many of the newest messages the profile shows. */
export const LATEST_MESSAGES = 5;

const byId = (b: BrokerBook, id: string | undefined): BrokerClient | null =>
  id === undefined ? null : b.clients.find((c) => c.id === id) ?? null;

function householdTree(b: BrokerBook, c: BrokerClient): HouseholdTree | null {
  const household = b.households.find((h) => h.id === c.householdId);
  if (household === undefined) return null;
  const some = (ids: readonly string[]): BrokerClient[] => ids
    .map((id) => byId(b, id)).filter((x): x is BrokerClient => x !== null);
  return { household, head: byId(b, household.headId),
    spouse: byId(b, household.spouseId), children: some(household.childIds),
    beneficiaries: some(household.beneficiaryIds) };
}

function companyTree(b: BrokerBook, c: BrokerClient): CompanyTree {
  const fleets = b.fleets.filter((f) => f.companyId === c.id).map((fleet) =>
    ({ fleet, vehicles: b.vehicles.filter((v) => v.fleetId === fleet.id) }));
  const covered = b.members.filter((m) => m.companyId === c.id &&
    m.leftOn === undefined);
  return { contact: c.contactPerson ?? null, fleets, covered };
}

export function profileOf(b: BrokerBook, id: string,
  own: BkPrem = NO_PREM, consentAdded: readonly ConsentNote[] = [],
  sent: readonly SentMessage[] = []): Profile | null {
  const client = byId(b, id);
  if (client === null) return null;
  const scope = scopeOf(b, client);
  const ids = idsOf(scope);
  const policies = policiesOf(b, ids).sort(byStatusThenEnd);
  const opps = new Set(b.opportunities.filter((o) =>
    o.clientId !== undefined && ids.has(o.clientId)).map((o) => o.id));
  const all = messagesOf(b, id, sent);
  return {
    client,
    household: client.kind === "individual" ? householdTree(b, client) : null,
    company: client.kind === "company" ? companyTree(b, client) : null,
    vehicles: b.vehicles.filter((v) => ids.has(v.ownerId)),
    policies,
    claims: b.claims.filter((x) => ids.has(x.clientId))
      .sort((x, y) => y.filedOn.localeCompare(x.filedOn)),
    quotes: b.quotes.filter((q) => opps.has(q.opportunityId))
      .sort((x, y) => y.createdOn.localeCompare(x.createdOn)),
    messages: all.slice(0, LATEST_MESSAGES),
    messageCount: all.length,
    consents: consentsOf(b, id, consentAdded),
    documents: b.documents.filter((d) => ids.has(d.clientId)),
    pastDue: pastDueOf(b, ids, own),
    crossSell: crossSellOf(policies),
  };
}

/** Every message for one client, newest first (the full timeline). */
export const messagesOf = (b: BrokerBook, id: string,
  sent: readonly SentMessage[] = []): TimelineRow[] =>
  threadOf(allRows(b.messages, sent), id).reverse();

export const insurerName = (b: BrokerBook, id: string): string =>
  b.insurers.find((i) => i.id === id)?.name ?? id;

export type { Channel };

// ------------------------------------------------------ waiting for a seat

/** One piece of pending work, for a Home or To-do list to show. */
export interface Waiting {
  clientId: string;
  /** The seat that acts next (docs/briefs/BROKER-STATES.md). */
  seat: "employee";
  /** What it waits for, in the shared words. */
  what: "overdue-premium";
  /** The amount overdue, whole fils. */
  fils: Fils;
}

/**
 * Pending work this module knows of: a client whose premium is overdue
 * waits for the client to pay, and the account handler (the employee
 * seat) contacts them. Read only: J1 wires it to the Homes.
 */
export function waitingFor(b: BrokerBook, seat: Waiting["seat"],
  own: BkPrem = NO_PREM): Waiting[] {
  if (seat !== "employee") return [];
  const out: Waiting[] = [];
  for (const c of b.clients) {
    const pd = pastDueOf(b, new Set([c.id]), own);
    if (pd !== null) {
      out.push({ clientId: c.id, seat, what: "overdue-premium",
        fils: pd.total });
    }
  }
  return out.sort((x, y) => (x.fils < y.fils ? 1 : x.fils > y.fils ? -1 : 0));
}

/** The receipt number of a paid invoice the client bought online, when
 * the book holds one (the journey's receipt); else null. */
export function receiptOf(book: BrokerBook, invoiceNo: string):
  string | null {
  const inv = book.invoices.find((x) => x.invoiceNo === invoiceNo);
  const pay = inv === undefined ? undefined : book.payments.find((x) =>
    x.invoiceId === inv.id && x.id.startsWith("RCT-"));
  return pay === undefined ? null : pay.id;
}
