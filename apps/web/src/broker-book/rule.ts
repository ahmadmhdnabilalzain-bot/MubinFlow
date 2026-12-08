import type { BrokerBook } from "../broker-clients/source";
import { SLOT_EMP, slotsOf, type StaffSlot } from "./staff";

/**
 * Whose book is it (broker edition, OB1, the owner's decision of
 * 7 December 2026, 20:10): the sales team manager and the principal
 * broker see everything; a salesperson sees only their own leads and
 * clients and what hangs off them. ONE rule, here: every page that lists
 * or counts for a seat calls `bookOf` and keeps what `inMyBook` keeps,
 * so a count always equals the rows it stands for.
 *
 * Pure: no clock, no screen, no state of its own. The assignments the
 * manager made come in as `Staffing`.
 */

/** Who may see what: "all" or only "own". */
export type SeatKind = "all" | "own";

/** What the rule reads of a signed-in seat. */
export interface Viewer {
  role: string;
  grants: readonly string[];
  /** The roster person signed in (the persona's id when none is named). */
  emp: string | null;
  /** A client signed in: never a staff book. */
  client?: boolean;
}

/**
 * A salesperson (the plain employee seat, with no grant on top) sees
 * their own book. Everyone else keeps what the seat showed
 * before: the principal broker, the sales team manager (and the office
 * manager seats, which are manager seats), HR, IT, the back office and
 * the staff seats with their own work.
 */
export function seatKind(v: Viewer): SeatKind {
  if (v.client === true) return "own";
  if (v.role !== "employee") return "all";
  return v.grants.length === 0 ? "own" : "all";
}

/** A client's producer and account handler, as of now. */
export interface ClientStaff {
  producer: StaffSlot | null;
  handler: StaffSlot | null;
}

/** The assignments in force: who has each client and each opportunity. */
export interface Staffing {
  clientStaff(clientId: string): ClientStaff;
  /** The roster person who owns a sales opportunity, or null. */
  oppOwner(oppId: string): string | null;
}

export interface Book {
  /** True: the whole company (manager, principal broker, back office). */
  readonly all: boolean;
  /** The salesperson, or null for a seat that sees all. */
  readonly emp: string | null;
  readonly slots: readonly StaffSlot[];
  /** Is this client (or what hangs off it) in the book? */
  client(clientId: string | null | undefined): boolean;
  /** Does this roster person own the record (a lead, an opportunity)? */
  owns(emp: string | null | undefined): boolean;
  /** Is this staff slot the salesperson's own? */
  slot(slot: StaffSlot | null | undefined): boolean;
}

/** The book a seat sees. A salesperson with no slot (a roster person
 * who sells nothing) holds an empty book, never the whole company's. */
export function bookOf(v: Viewer, staffing: Staffing): Book {
  if (seatKind(v) === "all") {
    return { all: true, emp: null, slots: [], client: () => true,
      owns: () => true, slot: () => true };
  }
  const slots = slotsOf(v.emp);
  const mine = (s: StaffSlot | null): boolean =>
    s !== null && slots.includes(s);
  return { all: false, emp: v.emp, slots,
    client: (id) => {
      if (id === null || id === undefined) return false;
      const c = staffing.clientStaff(id);
      return mine(c.producer) || mine(c.handler);
    },
    owns: (emp) => emp !== null && emp !== undefined && emp === v.emp,
    slot: (s) => mine(s ?? null) };
}

/** What a record names: its client, its owner, or both. */
export interface Owned {
  clientId?: string | null | undefined;
  owner?: string | null | undefined;
}

/** The one question every page asks of a row. */
export const inMyBook = (b: Book, r: Owned): boolean =>
  b.all || b.client(r.clientId) || b.owns(r.owner);

/** The roster people who have a client: producer first, then handler. */
export function holdersOf(s: Staffing, clientId: string): string[] {
  const c = s.clientStaff(clientId);
  return [c.producer, c.handler].filter((x): x is StaffSlot => x !== null)
    .map((x) => SLOT_EMP[x]);
}

/* ---- the data set, scoped ------------------------------------------ */

type Id = { id: string };
interface Scoped { clients: readonly Id[] }

/**
 * The broker data set with the assignments applied: a client's
 * producer and handler (and so its policies') are the manager's latest
 * choice, and an online buyer nobody has been given is held by nobody.
 */
export function withStaffing<B extends BrokerBook>(b: B, s: Staffing): B {
  const of = (id: string): ClientStaff => s.clientStaff(id);
  const slot = (x: StaffSlot | null, was: StaffSlot): StaffSlot => x ?? was;
  return { ...b,
    clients: b.clients.map((c) => ({ ...c,
      producer: slot(of(c.id).producer, c.producer),
      handler: slot(of(c.id).handler, c.handler) })),
    policies: b.policies.map((p) => ({ ...p,
      producer: slot(of(p.clientId).producer, p.producer),
      handler: slot(of(p.clientId).handler, p.handler) })),
  };
}

const keep = <T>(xs: readonly T[], f: (x: T) => boolean): T[] =>
  xs.filter(f);

/**
 * The book of one seat: only the clients in `b`, and only what hangs
 * off them (policies, vehicles, fleets, members, endorsements, claims,
 * invoices and their payments, links and plans, renewals, messages,
 * documents, app invites, consents, expected commission), and only the
 * opportunities and quotations the salesperson owns or that are about
 * their clients. The full book comes back for a seat that sees all.
 */
export function scopeBook<B extends Scoped>(data: B, b: Book,
  s: Staffing): B {
  if (b.all) return data;
  const d = data as unknown as Record<string, readonly unknown[]>;
  const out = { ...data } as unknown as Record<string, unknown>;
  const cl = (x: unknown): boolean =>
    b.client((x as { clientId?: string }).clientId);
  const clients = keep(data.clients, (c) => b.client(c.id));
  const policyIds = new Set((d["policies"] ?? []).filter(cl)
    .map((p) => (p as Id).id));
  const opps = keep((d["opportunities"] ?? []) as readonly {
    id: string; owner: StaffSlot; clientId?: string }[],
  (o) => b.client(o.clientId) ||
    b.owns(s.oppOwner(`b-${o.id}`) ?? SLOT_EMP[o.owner]));
  const oppIds = new Set(opps.map((o) => o.id));
  const set = (k: string, f: (x: never) => boolean): void => {
    if (k in d) out[k] = (d[k] ?? []).filter(f as (x: unknown) => boolean);
  };
  out["clients"] = clients;
  out["opportunities"] = opps;
  set("households", (h: { headId: string }) => b.client(h.headId));
  set("consents", cl); set("claims", cl); set("invoices", cl);
  set("payments", cl); set("messages", cl); set("documents", cl);
  set("appInvites", cl); set("paymentLinks", cl); set("instalmentPlans", cl);
  set("policies", cl);
  set("vehicles", (v: { ownerId: string }) => b.client(v.ownerId));
  set("fleets", (f: { companyId: string }) => b.client(f.companyId));
  set("members", (m: { companyId: string }) => b.client(m.companyId));
  set("endorsements", (e: { policyId: string }) =>
    policyIds.has(e.policyId));
  set("renewals", (r: { policyId: string }) => policyIds.has(r.policyId));
  set("expectedCommissions", (e: { policyId: string }) =>
    policyIds.has(e.policyId));
  set("quotes", (q: { opportunityId: string }) =>
    oppIds.has(q.opportunityId));
  return out as B;
}

/** The plain refusal a salesperson reads when opening something that is
 * in another person's book (or in nobody's yet): one wording for a
 * client, a claim, a quotation, a policy, an invoice, a group or a
 * fleet. `thing` is the noun ("client" by default). */
export function refusalFor(s: Staffing, clientId: string,
  nameOf: (emp: string) => string, thing = "client"): string {
  const who = holdersOf(s, clientId).map(nameOf);
  const named = [...new Set(who)];
  if (named.length === 0) {
    return `This ${thing} is not in your book yet. Ask the sales team ` +
      "manager to assign it.";
  }
  return `This ${thing} is in ${named.join(" and ")}'s book. Ask the ` +
    "sales team manager to reassign it.";
}
