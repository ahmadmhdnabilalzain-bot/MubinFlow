import { PACKS, resolvePack } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { brokerBook } from "../../src/broker-clients/source";
import { reduce, INITIAL, type DemoState } from "../../src/demo/state";
import { restrictWorld } from "../../src/crm/book-world";
import { world } from "../../src/crm/world";
import { mayAssign } from "../../src/broker-book/assign";
import { unassignedLeads } from "../../src/broker-book/queue";
import { bookOf, refusalFor, scopeBook, seatKind, withStaffing }
  from "../../src/broker-book/rule";
import { SHARE_ORDER, staffingOf } from "../../src/broker-book/state";
import { baseOf, viewOf } from "../../src/broker-book/view";
import { SALESPEOPLE, SLOT_EMP, slotsOf } from "../../src/broker-book/staff";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * Whose book is it (OB1): the rule per seat, the refusal, "Assign to",
 * "Share out evenly", and a reassigned client moving whole. Driven
 * through the app's own reducer, so the desk's step that moves the
 * desk's rows runs too.
 */
const d = buildDemoData();
const JEROME = "emp-017";
const AISHA = "emp-019";
const MGR = "emp-016";
const ON = "2026-11-02";

beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error("sahra pack");
  setTenantConfig(r.config);
});
afterEach(() => setTenantConfig(null));

const seat = (role: DemoState["role"], grants: string[] = []): DemoState =>
  ({ ...INITIAL, role, seatGrants: grants as never });
/** The same state with a person signed in: the manager (a manager
 * seat), or a salesperson (the plain employee seat). */
const as = (s: DemoState, emp: string): DemoState => emp === MGR
  ? { ...s, role: "manager", seatGrants: [], meId: null }
  : { ...s, role: "employee", seatGrants: [],
    meId: emp === JEROME ? null : emp };
const lead = (s: DemoState, key: string, name: string): DemoState =>
  reduce(s, { type: "broker-funnel-lead", key, name, phone: "050 000 0001",
    email: "x@demo.example", emirate: "dubai", campaignId: null,
    saved: null, by: "visitor", on: ON });
const leadId = (key: string): string => `b-lead-fn-${key}`;
const ownerOf = (s: DemoState, id: string): string | undefined =>
  world(s.crm).leads.find((l) => l.id === id)?.owner;
const view = (s: DemoState) => viewOf(d, s);

describe("the rule per seat", () => {
  it("manager, principal broker, back office and HR see everything", () => {
    expect(seatKind({ role: "gm", grants: [], emp: null })).toBe("all");
    expect(seatKind({ role: "manager", grants: [], emp: null })).toBe("all");
    expect(seatKind({ role: "hr", grants: [], emp: null })).toBe("all");
    expect(seatKind({ role: "employee", grants: ["finance_officer"],
      emp: null })).toBe("all");
    expect(seatKind({ role: "employee", grants: ["accountant"],
      emp: null })).toBe("all");
  });

  it("a plain employee seat, and a client, see only their own", () => {
    expect(seatKind({ role: "employee", grants: [], emp: JEROME }))
      .toBe("own");
    expect(seatKind({ role: "gm", grants: [], emp: null, client: true }))
      .toBe("own");
  });

  it("the five salespeople hold one slot each; the table is whole", () => {
    expect(SALESPEOPLE).toHaveLength(5);
    for (const p of SALESPEOPLE) {
      expect(slotsOf(p.emp)).toEqual([p.slot]);
      expect(SLOT_EMP[p.slot]).toBe(p.emp);
    }
    expect(new Set(SALESPEOPLE.map((p) => p.emp)).size).toBe(5);
  });

  it("an account handler's book is their clients: the two handlers " +
    "split the whole book with no client in both", () => {
    const all = brokerBook().clients;
    const jerome = view(as(seat("employee"), JEROME)).book;
    const aisha = view(as(seat("employee"), AISHA)).book;
    const a = all.filter((c) => jerome.client(c.id));
    const b = all.filter((c) => aisha.client(c.id));
    expect(a.length).toBeGreaterThan(30);
    expect(b.length).toBeGreaterThan(30);
    expect(a.length + b.length).toBe(all.length);
    expect(a.filter((c) => aisha.client(c.id))).toEqual([]);
  });

  it("a producer's book is the clients they produce; a person who sells " +
    "nothing holds an empty book, never the company's", () => {
    const rakib = view(as(seat("employee"), "emp-018")).book;
    const mine = brokerBook().clients.filter((c) => rakib.client(c.id));
    expect(mine.length).toBeGreaterThan(20);
    expect(mine.every((c) => c.producer === "PR-01")).toBe(true);
    const nobody = view(as(seat("employee"), "emp-005")).book;
    expect(brokerBook().clients.some((c) => nobody.client(c.id)))
      .toBe(false);
  });

  it("the manager's book is the whole company", () => {
    const m = view(seat("manager")).book;
    expect(m.all).toBe(true);
    expect(brokerBook().clients.every((c) => m.client(c.id))).toBe(true);
  });

  it("a bank company has no books: every seat sees all", () => {
    setTenantConfig(null);
    expect(view(as(seat("employee"), JEROME)).book.all).toBe(true);
  });
});

describe("the data set cut to a book", () => {
  it("keeps only the clients and what hangs off them", () => {
    const v = view(as(seat("employee"), JEROME));
    const cut = scopeBook(withStaffing(brokerBook(), v.staffing), v.book,
      v.staffing);
    const ids = new Set(cut.clients.map((c) => c.id));
    expect(cut.clients.length).toBeLessThan(brokerBook().clients.length);
    for (const k of ["policies", "claims", "invoices", "messages",
      "documents", "vehicles"] as const) {
      expect(cut[k].length, k).toBeLessThan(brokerBook()[k].length);
    }
    expect(cut.policies.every((p) => ids.has(p.clientId))).toBe(true);
    expect(cut.claims.every((c) => ids.has(c.clientId))).toBe(true);
    expect(cut.invoices.every((i) => ids.has(i.clientId))).toBe(true);
    expect(cut.messages.every((m) => ids.has(m.clientId))).toBe(true);
    expect(cut.documents.every((x) => ids.has(x.clientId))).toBe(true);
  });

  it("the manager's cut is the whole book", () => {
    const v = view(seat("manager"));
    const cut = scopeBook(withStaffing(brokerBook(), v.staffing), v.book,
      v.staffing);
    expect(cut.clients).toHaveLength(brokerBook().clients.length);
    expect(cut.policies).toHaveLength(brokerBook().policies.length);
  });
});

describe("the refusal", () => {
  it("names the person whose book the client is in", () => {
    const s = staffingOf(seat("manager").brokerBook, baseOf);
    const c = brokerBook().clients.find((x) => x.handler === "AH-02")!;
    const name = (emp: string): string => emp === AISHA ? "Aisha" :
      emp === "emp-018" ? "Rakib" : emp;
    const text = refusalFor(s, c.id, name);
    expect(text).toContain("Aisha");
    expect(text).toMatch(new RegExp("^This client is in .*'s book\\. " +
      "Ask the sales team manager to reassign it\\.$"));
  });

  it("says so plainly when nobody holds the client yet", () => {
    const s = staffingOf(seat("manager").brokerBook, baseOf);
    expect(refusalFor(s, "fnc-1", (e) => e)).toBe("This client is not in " +
      "your book yet. Ask the sales team manager to assign it.");
  });
});

describe("assigning a lead", () => {
  it("an online lead starts with nobody and waits in the queue", () => {
    const s = lead(seat("manager"), "a1", "Maha Demo");
    expect(ownerOf(s, leadId("a1"))).toBe("");
    expect(unassignedLeads(world(s.crm).leads).map((l) => l.id))
      .toEqual([leadId("a1")]);
    // No salesperson sees it, the manager does.
    const sees = (emp: string): boolean => restrictWorld(world(s.crm),
      view(as(seat("employee"), emp)).book).leads
      .some((l) => l.id === leadId("a1"));
    expect([sees(JEROME), sees(AISHA)]).toEqual([false, false]);
    expect(restrictWorld(world(s.crm), view(seat("manager")).book).leads
      .some((l) => l.id === leadId("a1"))).toBe(true);
  });

  it("the manager gives it to a salesperson: they see it at once, with " +
    "a task, and the log and the audit line say who, to whom and why", () => {
    let s = lead(seat("manager"), "a2", "Hind Demo");
    s = reduce(as(s, MGR), { type: "book-assign", kind: "lead",
      recordId: leadId("a2"), to: AISHA, reason: "Covers Sharjah",
      by: MGR, on: ON });
    expect(ownerOf(s, leadId("a2"))).toBe(AISHA);
    expect(unassignedLeads(world(s.crm).leads)).toEqual([]);
    const mine = restrictWorld(world(s.crm),
      view(as(seat("employee"), AISHA)).book);
    expect(mine.leads.map((l) => l.id)).toContain(leadId("a2"));
    const other = restrictWorld(world(s.crm),
      view(as(seat("employee"), JEROME)).book);
    expect(other.leads.map((l) => l.id)).not.toContain(leadId("a2"));
    const task = s.crm.activities.find((a) =>
      a.subject === "New lead: Hind Demo");
    expect(task?.owner).toBe(AISHA);
    expect(task?.doneOn).toBeNull();
    expect(s.brokerBook.log).toHaveLength(1);
    expect(s.brokerBook.log[0]).toMatchObject({ kind: "lead", to: AISHA,
      by: MGR, reason: "Covers Sharjah", how: "assign" });
  });

  it("an opportunity a client made by accepting in their app is in " +
    "that client's handler's book, and not in the other handler's", () => {
    const base = world(seat("manager").crm);
    const made = { ...base.opps[0]!, id: "bq-opp-t1", companyId: null,
      owner: "client:cli-053" };
    const w = { ...base, opps: [...base.opps, made] };
    const ids = (emp: string): string[] => restrictWorld(w,
      view(as(seat("employee"), emp)).book).opps.map((o) => o.id);
    // cli-053 is in Jerome's book (AH-01), not Aisha's (AH-02).
    expect(ids(JEROME)).toContain("bq-opp-t1");
    expect(ids(AISHA)).not.toContain("bq-opp-t1");
  });

  it("a salesperson cannot assign, and a missing reason is refused", () => {
    const s0 = lead(seat("manager"), "a3", "Zaid Demo");
    const asEmployee = reduce(as(seat("employee"), JEROME),
      { type: "book-assign", kind: "lead", recordId: leadId("a3"),
        to: AISHA, reason: "x", by: JEROME, on: ON });
    expect(asEmployee.brokerBook.log).toHaveLength(0);
    expect(mayAssign(seat("employee"))).toBe(false);
    const noReason = reduce(as(s0, MGR), { type: "book-assign",
      kind: "lead", recordId: leadId("a3"), to: AISHA, reason: "  ",
      by: MGR, on: ON });
    expect(noReason.brokerBook.log).toHaveLength(0);
    expect(ownerOf(noReason, leadId("a3"))).toBe("");
    const notSales = reduce(as(s0, MGR), { type: "book-assign",
      kind: "lead", recordId: leadId("a3"), to: "emp-001", reason: "x",
      by: MGR, on: ON });
    expect(notSales.brokerBook.log).toHaveLength(0);
  });

  it("the principal broker may assign too", () => {
    const s0 = lead(seat("gm"), "a4", "Sami Demo");
    const s = reduce(s0, { type: "book-assign", kind: "lead",
      recordId: leadId("a4"), to: JEROME, reason: "Handles motor",
      by: "emp-001", on: ON });
    expect(ownerOf(s, leadId("a4"))).toBe(JEROME);
  });
});

describe("share out evenly", () => {
  const three = (): DemoState => ["b1", "b2", "b3"].reduce((s, k) =>
    lead(s, k, `Lead ${k}`), seat("manager"));

  it("gives each lead to the next salesperson in turn, oldest first", () => {
    const s = reduce(as(three(), MGR), { type: "book-share-out", by: MGR,
      on: ON });
    expect(["b1", "b2", "b3"].map((k) => ownerOf(s, leadId(k))))
      .toEqual(SHARE_ORDER.slice(0, 3));
    expect(unassignedLeads(world(s.crm).leads)).toEqual([]);
    expect(s.brokerBook.cursor).toBe(3);
    expect(s.brokerBook.log.every((l) => l.how === "share")).toBe(true);
  });

  it("is deterministic and carries on where it stopped", () => {
    const a = reduce(as(three(), MGR), { type: "book-share-out", by: MGR,
      on: ON });
    const b = reduce(as(three(), MGR), { type: "book-share-out", by: MGR,
      on: ON });
    expect(a.brokerBook).toEqual(b.brokerBook);
    const more = ["c1", "c2", "c3"].reduce((s, k) =>
      lead(s, k, `Lead ${k}`), a);
    const s = reduce(as(more, MGR), { type: "book-share-out", by: MGR,
      on: ON });
    expect(["c1", "c2", "c3"].map((k) => ownerOf(s, leadId(k))))
      .toEqual([3, 4, 0].map((i) => SHARE_ORDER[i]));
  });

  it("each assignee gets a task and sees the lead; a salesperson " +
    "cannot share out", () => {
    const s = reduce(as(three(), MGR), { type: "book-share-out", by: MGR,
      on: ON });
    for (const [k, emp] of [["b1", SHARE_ORDER[0]!],
      ["b2", SHARE_ORDER[1]!]] as const) {
      expect(s.crm.activities.some((a) => a.owner === emp &&
        a.subject === `New lead: Lead ${k}`)).toBe(true);
      expect(restrictWorld(world(s.crm), view(as(seat("employee"),
        emp)).book).leads.map((l) => l.id)).toContain(leadId(k));
    }
    const refused = reduce(as(three(), JEROME), { type: "book-share-out",
      by: JEROME, on: ON });
    expect(unassignedLeads(world(refused.crm).leads)).toHaveLength(3);
    expect(refused.brokerBook.log).toHaveLength(0);
  });
});

describe("reassigning a client", () => {
  const client = () => {
    const w = world(seat("manager").crm);
    const comp = w.companies.find((c) => /^b-comp-cli-/.test(c.id) &&
      w.opps.some((o) => o.companyId === c.id))!;
    const id = comp.id.replace(/^b-comp-/, "");
    return { id, comp, c: brokerBook().clients.find((x) => x.id === id)! };
  };
  const give = (id: string, to: string, also?: string): DemoState =>
    reduce(as(seat("manager"), MGR), { type: "book-assign", kind: "client",
      recordId: id, to, ...(also === undefined ? {} : { alsoTo: also }),
      reason: "Rebalancing the books", by: MGR, on: ON });

  it("moves the client, its renewals, quotations and open tasks", () => {
    const { id, comp, c } = client();
    const from = view(seat("manager"));
    const holder = SALESPEOPLE.find((p) => p.slot === c.handler)!.emp;
    const to = SALESPEOPLE.find((p) => p.slot.startsWith("AH") &&
      p.emp !== holder)!.emp;
    const s = give(id, to);
    const own = (st: DemoState, emp: string) =>
      view(as(st, emp)).book;
    // The client and what hangs off it leave one book, join the other.
    expect(own(s, to).client(id)).toBe(true);
    expect(own(s, holder).client(id)).toBe(false);
    const v = view(as(s, to));
    const cut = scopeBook(withStaffing(brokerBook(), v.staffing), v.book,
      v.staffing);
    const policies = brokerBook().policies.filter((p) => p.clientId === id);
    expect(policies.length).toBeGreaterThan(0);
    expect(policies.every((p) => cut.policies.some((x) => x.id === p.id)))
      .toBe(true);
    const was = scopeBook(withStaffing(brokerBook(), view(as(s, holder))
      .staffing), view(as(s, holder)).book, view(as(s, holder)).staffing);
    expect(was.policies.some((p) => p.clientId === id)).toBe(false);
    // The desk's rows follow: company, opportunities, renewals.
    const w = world(s.crm);
    const newOwner = SLOT_EMP[s.brokerBook.clients[id]!.producer!];
    expect(w.companies.find((x) => x.id === comp.id)!.owner).toBe(newOwner);
    for (const o of w.opps.filter((x) => x.companyId === comp.id)) {
      expect(o.owner).toBe(newOwner);
    }
    for (const r of w.renewals.filter((x) => w.opps.some((o) =>
      o.id === x.oppId && o.companyId === comp.id))) {
      expect(r.owner).toBe(newOwner);
    }
    expect(from.book.client(id)).toBe(true);
  });

  it("takes a producer and an account handler together", () => {
    const { id } = client();
    const s = give(id, "emp-014", AISHA);
    expect(s.brokerBook.clients[id]).toEqual({ producer: "PR-02",
      handler: "AH-02" });
    expect(s.brokerBook.log[0]).toMatchObject({ to: "emp-014",
      alsoTo: AISHA });
  });

  it("an online buyer given out arrives with its lead", () => {
    const s0 = lead(seat("manager"), "d1", "Buyer Demo");
    const cid = "fnc-9";
    const withBuyer: DemoState = { ...s0, crm: { ...s0.crm,
      leads: s0.crm.leads.map((l) => l.id === leadId("d1")
        ? { ...l, state: "converted" as const,
          companyId: `b-comp-${cid}` } : l) } };
    const s = reduce(as(withBuyer, MGR), { type: "book-assign",
      kind: "lead", recordId: leadId("d1"), to: AISHA, reason: "Sharjah",
      by: MGR, on: ON });
    expect(s.brokerBook.clients[cid]).toEqual({ producer: null,
      handler: "AH-02" });
    expect(view(as(s, AISHA)).book.client(cid)).toBe(true);
    expect(view(as(s, JEROME)).book.client(cid)).toBe(false);
    expect(view(seat("manager")).book.client(cid)).toBe(true);
  });
});

describe("bookOf without assignments", () => {
  it("an online client belongs to nobody", () => {
    const st = staffingOf(seat("manager").brokerBook, baseOf);
    const b = bookOf({ role: "employee", grants: [], emp: JEROME }, st);
    expect(b.client("fnc-3")).toBe(false);
  });
});
