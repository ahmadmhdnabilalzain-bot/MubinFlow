import { PACKS, resolvePack } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { brokerBook } from "../../src/broker-clients/source";
import { bookOf, refusalFor, scopeBook, withStaffing }
  from "../../src/broker-book/rule";
import { titleOf } from "../../src/broker-book/staff";
import { viewOf } from "../../src/broker-book/view";
import { expiryItems } from "../../src/broker-expiry/model";
import { buildFleetGroups, fleetClientId }
  from "../../src/broker-fleets/rules";
import { groupCompanies } from "../../src/broker-group-medical/source";
import { inBook } from "../../src/broker-funnel/mine";
import { booksOfState } from "../../src/broker-premiums/issued";
import { booksIn } from "../../src/broker-premiums/scope";
import { cashByLine } from "../../src/broker-premiums/world";
import { renewalTasks, renewalNotes }
  from "../../src/broker-renewals/work";
import { renewalCounts } from "../../src/broker-renewals/count";
import { clientSignInHeads } from "../../src/broker-client/viewer";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { factsOf } from "../../src/home/broker/facts";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { setTenantConfig } from "../../src/tenant/tenant";
import { staffSeats } from "../../src/start/start";
import { EN } from "../../src/start/words";

/**
 * The own-book rule where it was still missing (OB2, the owner's
 * decision of 7 December 2026): tasks, premiums, past due, cash flow,
 * invoices by address, group medical, fleets, documents expiring,
 * client app access, the sales overview figure, online quotes, the bell
 * and the refusal wording. For each page a salesperson's rows are a
 * subset of the manager's, name no other-book client, and add up with
 * the other salesperson's; finance seats keep the whole book.
 */
/** The broker's demo data, built once the tenant is set. */
let built: ReturnType<typeof buildDemoData> | null = null;
const dd = () => (built ??= buildDemoData());
const JEROME = "emp-017";
const AISHA = "emp-019";

beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error("sahra pack");
  setTenantConfig(r.config);
  dd();
});
afterEach(() => setTenantConfig(null));

const stateOf = (emp: string | null): DemoState => emp === null
  ? { ...INITIAL, role: "manager", seatGrants: [] }
  : { ...INITIAL, role: "employee", seatGrants: [],
    meId: emp === JEROME ? null : emp };
const FINANCE: DemoState = { ...INITIAL, role: "employee",
  seatGrants: ["finance_officer"], meId: "emp-026" };
const SEATS = [["Jerome", JEROME], ["Aisha", AISHA]] as const;
const viewFor = (s: DemoState) => viewOf(dd(), s);
const holders = (id: string, emp: string): boolean =>
  viewFor(stateOf(emp)).book.client(id);

describe("tasks and the bell (finding 1, 8)", () => {
  it("the two handlers' renewal tasks split the company's", () => {
    const all = renewalTasks(dd(), FINANCE).length;
    const j = renewalTasks(dd(), stateOf(JEROME)).length;
    const a = renewalTasks(dd(), stateOf(AISHA)).length;
    expect(all).toBeGreaterThan(0);
    expect(j).toBeGreaterThan(0);
    expect(a).toBeGreaterThan(0);
    expect(j + a).toBe(all);
  });

  it.each(SEATS)("%s: no task or bell line names the other book", (_n,
    emp) => {
    const other = emp === JEROME ? AISHA : JEROME;
    const mine = stateOf(emp);
    const text = [...inboxTasks(dd(), mine), ...inboxNotes(dd(), mine)]
      .map((x) => `${x.title} ${x.detail ?? ""} ${(x as { body?: string })
        .body ?? ""}`).join("\n");
    const foreign = brokerBook().clients.filter((c) =>
      holders(c.id, other) && !holders(c.id, emp));
    expect(foreign.length).toBeGreaterThan(20);
    for (const c of foreign) expect(text).not.toContain(c.name);
  });

  it("the notice and bell counts are the seat's own, the manager's all",
    () => {
      const all = renewalNotes(dd(), FINANCE).length;
      expect(renewalNotes(dd(), stateOf(JEROME)).length +
        renewalNotes(dd(), stateOf(AISHA)).length).toBe(all);
      const f = (s: DemoState) => factsOf(s, viewFor(s)).windowsMine;
      expect(f(stateOf(JEROME)).d15 + f(stateOf(AISHA)).d15)
        .toBe(f(stateOf(null)).d15);
    });

  it("a lead given to a salesperson is a task, a Home row and a bell line",
    () => {
      const s: DemoState = { ...stateOf(AISHA), crm: { ...INITIAL.crm,
        activities: [{ id: "b-act-as-t1", type: "follow-up", kind: "task",
          subject: "New lead: Omar Demo Buyer", note: "", recordKind: "lead",
          recordId: "b-lead-fn-fj-0001", owner: AISHA, due: "2026-10-27",
          doneOn: null, doneBy: null, by: "emp-016", on: "2026-10-27",
          origin: "hand" }] } as DemoState["crm"] };
      expect(factsOf(s, viewFor(s)).newLeadTasks.map((x) => x.name))
        .toEqual(["Omar Demo Buyer"]);
      expect(inboxTasks(dd(), s).some((t) =>
        t.title === "New lead: Omar Demo Buyer")).toBe(true);
      expect(inboxNotes(dd(), s).some((n) =>
        n.title === "New lead: Omar Demo Buyer")).toBe(true);
      // Not Jerome's.
      const j = { ...s, meId: null } as DemoState;
      expect(factsOf(j, viewFor(j)).newLeadTasks).toEqual([]);
    });
});

describe("premiums, past due, cash flow, invoices (finding 2)", () => {
  const raw = brokerBook();
  const all = booksOfState(raw as never, { bkPrem: INITIAL.bkPrem,
    crm: {} });
  const cut = (emp: string) => {
    const v = viewFor(stateOf(emp));
    const book = scopeBook(withStaffing(raw, v.staffing), v.book,
      v.staffing);
    return booksIn(all, book as never, (id) => v.book.client(id));
  };

  it.each(SEATS)("%s: rows are a subset with no other-book client", (_n,
    emp) => {
    const b = cut(emp);
    const ids = new Set(all.invoices.map((v) => v.inv.id));
    expect(b.invoices.length).toBeGreaterThan(0);
    for (const v of b.invoices) {
      expect(ids.has(v.inv.id)).toBe(true);
      expect(holders(v.inv.clientId, emp)).toBe(true);
    }
    for (const x of b.pastDue) expect(holders(x.clientId, emp)).toBe(true);
  });

  it("the two books add up to the company's, in rows and in money", () => {
    const j = cut(JEROME), a = cut(AISHA);
    expect(j.invoices.length + a.invoices.length).toBe(all.invoices.length);
    expect(j.pastDue.length + a.pastDue.length).toBe(all.pastDue.length);
    const sum = (xs: readonly { owed: bigint }[]) =>
      xs.reduce((n, x) => n + x.owed, 0n);
    expect(sum(j.pastDue) + sum(a.pastDue)).toBe(sum(all.pastDue));
    const cash = (b: typeof all) => cashByLine(b)
      .reduce((n, r) => n + r.billed, 0n);
    expect(cash(j) + cash(a)).toBe(cash(all));
  });

  it("finance seats and the manager keep the whole book; figures hold",
    () => {
      for (const s of [FINANCE, stateOf(null)]) {
        const f = factsOf(s, viewFor(s));
        expect(f.owed.invoices).toBe(6);
        expect(f.owed.fils).toBe(4565925n);
        expect(viewFor(s).book.all).toBe(true);
      }
    });
});

describe("group medical and fleets (finding 3)", () => {
  const raw = brokerBook();
  const groupsOf = (emp: string) => {
    const v = viewFor(stateOf(emp));
    return groupCompanies(scopeBook(withStaffing(raw, v.staffing),
      v.book, v.staffing) as never).map((g) => g.client.id);
  };

  it("each handler lists their own companies; together they are all", () => {
    const every = groupCompanies(raw as never).map((g) => g.client.id);
    const j = groupsOf(JEROME), a = groupsOf(AISHA);
    expect(every.length).toBeGreaterThan(0);
    expect([...j, ...a].sort()).toEqual([...every].sort());
    for (const id of j) expect(holders(id, JEROME)).toBe(true);
    for (const id of a) expect(holders(id, AISHA)).toBe(true);
  });

  it("fleets: a fleet is in the book of its company or household head", () => {
    const every = buildFleetGroups(raw as never);
    const mine = (emp: string) => every.filter((g) => {
      const owner = fleetClientId(raw as never, g.key);
      return owner !== null && holders(owner, emp);
    });
    expect(every.length).toBeGreaterThan(0);
    expect(mine(JEROME).length + mine(AISHA).length).toBe(every.length);
  });
});

describe("documents expiring (finding 4)", () => {
  const all = expiryItems(raw());
  function raw() { return brokerBook() as never; }
  const rowsOf = (emp: string) => all.filter((i) =>
    holders(i.clientId, emp));

  it.each(SEATS)("%s: own clients only, a subset of the manager's", (_n,
    emp) => {
    const rows = rowsOf(emp);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(all.length);
    for (const i of rows) expect(holders(i.clientId, emp)).toBe(true);
  });

  it("the manager's total is the two books plus the unassigned", () => {
    const j = rowsOf(JEROME).length, a = rowsOf(AISHA).length;
    const unassigned = all.filter((i) => !holders(i.clientId, JEROME)
      && !holders(i.clientId, AISHA)).length;
    expect(j + a + unassigned).toBe(all.length);
  });

  it("Home reads the same figure as the page", () => {
    for (const [, emp] of SEATS) {
      const s = stateOf(emp);
      const e = factsOf(s, viewFor(s)).expiryMine;
      expect(e.soon + e.expired).toBe(rowsOf(emp).length);
    }
    const m = stateOf(null);
    const e = factsOf(m, viewFor(m)).expiryMine;
    expect(e.soon + e.expired).toBe(all.length);
  });
});

describe("client app access (finding 5)", () => {
  it("each handler lists their own household heads; together all", () => {
    const heads = clientSignInHeads();
    const j = heads.filter((id) => holders(id, JEROME));
    const a = heads.filter((id) => holders(id, AISHA));
    expect(j.length).toBeGreaterThan(0);
    expect(a.length).toBeGreaterThan(0);
    expect(j.length + a.length).toBe(heads.length);
  });
});

describe("the sales overview renewals figure (finding 6)", () => {
  it("is the seat's own and the two add up to the company's", () => {
    const raw = brokerBook();
    const open = (emp: string | null) => {
      const s = stateOf(emp);
      const v = viewFor(s);
      return renewalCounts(scopeBook(withStaffing(raw, v.staffing), v.book,
        v.staffing) as never, s.brokerRenewal).open;
    };
    expect(open(JEROME)).toBeGreaterThan(0);
    expect(open(JEROME) + open(AISHA)).toBe(open(null));
  });
});

describe("online quotes (finding 7)", () => {
  const journey = (id: string, leadId: string | null,
    clientId: string | null) => ({ id, leadId, clientId }) as never;
  const leads = [
    { id: "b-lead-fn-a", owner: JEROME },
    { id: "b-lead-fn-b", owner: AISHA },
    { id: "b-lead-fn-c", owner: "" }];
  const bookOfEmp = (emp: string | null) => viewFor(stateOf(emp)).book;

  it("a buyer is for the person the lead was given to", () => {
    expect(inBook(bookOfEmp(JEROME), leads, journey("a", null, null)))
      .toBe(true);
    expect(inBook(bookOfEmp(AISHA), leads, journey("a", null, null)))
      .toBe(false);
    expect(inBook(bookOfEmp(AISHA), leads, journey("b", null, null)))
      .toBe(true);
  });

  it("an unassigned buyer is the manager's alone", () => {
    const j = journey("c", null, null);
    expect(inBook(bookOfEmp(JEROME), leads, j)).toBe(false);
    expect(inBook(bookOfEmp(AISHA), leads, j)).toBe(false);
    expect(inBook(bookOfEmp(null), leads, j)).toBe(true);
  });
});

describe("one refusal page (finding 12)", () => {
  const nameOf = (e: string): string => dd().people.person(e)?.name.en ?? e;

  it.each(["claim", "quotation", "policy", "invoice", "group", "fleet"])(
    "the %s page names the holder and says who reassigns", (thing) => {
      const st = viewFor(stateOf(JEROME)).staffing;
      const cl = brokerBook().clients.find((c) =>
        holders(c.id, AISHA) && !holders(c.id, JEROME))!;
      expect(refusalFor(st, cl.id, nameOf, thing)).toMatch(new RegExp(
        `^This ${thing} is in .*Aisha Al Muhairi.*'s book\\. Ask the ` +
        "sales team manager to reassign it\\.$"));
    });

  it("an online buyer nobody holds: not in your book yet", () => {
    const st = viewFor(stateOf(JEROME)).staffing;
    expect(refusalFor(st, "fnc-0001", nameOf, "claim")).toBe(
      "This claim is not in your book yet. Ask the sales team manager " +
      "to assign it.");
  });
});

describe("Lead intake and the start screen (finding 16, 19)", () => {
  it("Lead intake moves with the leads the journeys make", () => {
    const lead = (id: string, state: string) => ({ id, state, owner: "" });
    const s = { ...stateOf(null), crm: { ...INITIAL.crm,
      leads: [lead("l1", "new"), lead("l2", "working"),
        lead("l3", "disqualified")] } } as DemoState;
    const base = factsOf(stateOf(null), viewFor(stateOf(null))).stages;
    const more = factsOf(s, viewFor(s)).stages;
    const at = (xs: typeof base) => xs.find((r) =>
      r.stage === "lead_intake")!.count;
    expect(at(more)).toBe(at(base) + 2);
  });

  it("Aisha reads one title, the Assign list's, on the start card", () => {
    const card = staffSeats(dd()).find((x) => x.key === "salesperson")!;
    expect(card.seat).toBe(titleOf(AISHA));
    expect(card.seat).toBe("Account handler");
    expect(staffSeats(dd()).find((x) => x.key === "manager")!.seat)
      .toBe(titleOf("emp-016"));
  });

  it("the footer says what is true", () => {
    expect(EN.demo).toBe(
      "Demo: one set of data; each seat sees what its role allows.");
  });

  it("finance seats see all", () => {
    expect(bookOf({ role: "employee", grants: ["finance_officer"],
      emp: "emp-026" }, viewFor(FINANCE).staffing).all).toBe(true);
  });
});
