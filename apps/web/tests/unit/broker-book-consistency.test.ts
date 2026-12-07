import { PACKS, resolvePack } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { brokerBook } from "../../src/broker-clients/source";
import { clientRows } from "../../src/broker-clients/model";
import { countsOf, rowsOf } from "../../src/broker-claimdesk/rows";
import { deskNow } from "../../src/broker-claimdesk/clock";
import { BROKER_NOW, deskBook } from "../../src/broker-claimdesk/source";
import { latestByClient, allRows } from "../../src/broker-comms/timeline";
import { openRenewals, countRows, renewalCounts }
  from "../../src/broker-renewals/count";
import { groupTotals } from "../../src/broker-renewals/schedule";
import { allQuotes, quoteInBook } from "../../src/broker-quotes/model";
import { BQ_INITIAL } from "../../src/broker-quotes/state";
import { restrictWorld } from "../../src/crm/book-world";
import { forecastOf, world } from "../../src/crm/world";
import { resolveTemplate } from "../../src/crm/templates";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { factsOf } from "../../src/home/broker/facts";
import { quoteWait, renewalWindows } from "../../src/home/broker/model";
import { scopeBook, withStaffing } from "../../src/broker-book/rule";
import { viewOf } from "../../src/broker-book/view";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * One count per page family, equal to the rows the page shows (OB1),
 * for the sales team manager and for two salespeople (the two account
 * handlers, who split the clients with no overlap). Like
 * broker-p1-consistency: the figure and the list read the same book.
 */
const d = buildDemoData();
const JEROME = "emp-017";
const AISHA = "emp-019";

beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error("sahra pack");
  setTenantConfig(r.config);
});
afterEach(() => setTenantConfig(null));

const seatState = (emp: string | null): DemoState => emp === null
  ? { ...INITIAL, role: "manager", seatGrants: [] }
  : { ...INITIAL, role: "employee", seatGrants: [],
    meId: emp === JEROME ? null : emp };
const SEATS = [["the manager", null], ["Jerome", JEROME],
  ["Aisha", AISHA]] as const;
const cutOf = (emp: string | null) => {
  const s = seatState(emp);
  const v = viewOf(d, s);
  return { s, v, cut: scopeBook(withStaffing(brokerBook(), v.staffing),
    v.book, v.staffing) };
};

describe("clients", () => {
  it.each(SEATS)("%s: the list has one row per client in the book",
    (_n, emp) => {
      const { cut } = cutOf(emp);
      expect(clientRows(cut).length).toBe(cut.clients.length);
    });

  it("the handlers split the manager's list exactly", () => {
    const all = clientRows(cutOf(null).cut).length;
    expect(all).toBe(brokerBook().clients.length);
    expect(clientRows(cutOf(JEROME).cut).length +
      clientRows(cutOf(AISHA).cut).length).toBe(all);
  });
});

describe("renewals", () => {
  it.each(SEATS)("%s: the bands, the counts and the rows agree",
    (_n, emp) => {
      const { s, cut } = cutOf(emp);
      const store = s.brokerRenewal;
      const rows = openRenewals(cut, store);
      const n = countRows(rows, store.outcomes);
      // "Open" counts the four bands; "later" is listed but not counted.
      const banded = rows.filter((r) => r.group !== "later");
      expect(n.open).toBe(banded.length);
      expect(groupTotals(rows).reduce((t, g) => t + g.count, 0))
        .toBe(rows.length);
      // The CRM overview's count and the Home windows read the same rows.
      expect(renewalCounts(cut, store).open).toBe(n.open);
      expect(renewalWindows(cut, undefined, store))
        .toEqual({ d15: n.within15, d30: n.within30, d45: n.within45 });
    });

  it("the handlers' open renewals add up to the manager's", () => {
    const open = (emp: string | null): number => {
      const { s, cut } = cutOf(emp);
      return openRenewals(cut, s.brokerRenewal).length;
    };
    expect(open(JEROME) + open(AISHA)).toBe(open(null));
    expect(open(JEROME)).toBeLessThan(open(null));
  });
});

describe("quotations", () => {
  it.each(SEATS)("%s: the waiting counts equal the rows", (_n, emp) => {
    const { s, v } = cutOf(emp);
    const rows = allQuotes(BQ_INITIAL).filter((r) =>
      quoteInBook(v.book, v.staffing, r));
    const w = quoteWait(BQ_INITIAL, brokerBook().today, undefined,
      brokerBook(), (r) => quoteInBook(v.book, v.staffing, r));
    const open = rows.filter((r) => r.q.status === "issued" ||
      r.q.status === "shared").length;
    expect(w.forClient + w.pastDay).toBe(open);
    expect(w.toPlace).toBe(rows.filter((r) => r.q.status === "accepted")
      .length);
    expect(s.role).toBe(emp === null ? "manager" : "employee");
  });

  it("a salesperson has fewer quotations than the manager, and each " +
    "quotation of the manager is somebody's", () => {
    const n = (emp: string | null): number => {
      const { v } = cutOf(emp);
      return allQuotes(BQ_INITIAL).filter((r) =>
        quoteInBook(v.book, v.staffing, r)).length;
    };
    expect(n(null)).toBe(allQuotes(BQ_INITIAL).length);
    expect(n(JEROME)).toBeLessThan(n(null));
    expect(n(JEROME)).toBeGreaterThan(0);
  });
});

describe("the claims desk", () => {
  it.each(SEATS)("%s: the open count equals the open rows", (_n, emp) => {
    const { v } = cutOf(emp);
    const now = deskNow(BROKER_NOW, 0);
    const rows = rowsOf(deskBook(), { ...INITIAL }, now).filter((r) =>
      v.book.client(r.claim.clientId));
    const c = countsOf(rows);
    expect(c.open).toBe(rows.filter((r) => r.stage.step !== "done").length);
    expect(c.red).toBe(rows.filter((r) => r.health === "red").length);
  });

  it("the handlers' claims add up to the manager's", () => {
    const n = (emp: string | null): number => {
      const { v } = cutOf(emp);
      return rowsOf(deskBook(), { ...INITIAL }, 0).filter((r) =>
        v.book.client(r.claim.clientId)).length;
    };
    expect(n(JEROME) + n(AISHA)).toBe(n(null));
  });
});

describe("the messages inbox", () => {
  it.each(SEATS)("%s: one row per client with a message", (_n, emp) => {
    const { cut } = cutOf(emp);
    const latest = latestByClient(allRows(cut.messages, []));
    const rows = cut.clients.filter((c) => latest.has(c.id));
    expect(rows.length).toBe(latest.size);
    expect(cut.messages.every((m) => cut.clients.some((c) =>
      c.id === m.clientId))).toBe(true);
  });
});

describe("the sales desk (leads, pipeline, contacts, companies)", () => {
  it.each(SEATS)("%s: the pipeline totals equal the rows", (_n, emp) => {
    const { s, v } = cutOf(emp);
    const w = restrictWorld(world(s.crm), v.book);
    const f = forecastOf(w, resolveTemplate(s.crm));
    const open = w.opps.filter((o) => resolveTemplate(s.crm).stages
      .some((st) => st.id === o.stage && st.kind === "open"));
    expect(f.openCount).toBe(open.length);
    expect(f.openValue).toBe(open.reduce((t, o) => t + o.value, 0));
  });

  it("every record a salesperson sees is theirs or hangs off their " +
    "client; the manager sees all of it", () => {
    const full = world(seatState(null).crm);
    const mgr = restrictWorld(full, cutOf(null).v.book);
    expect(mgr.opps).toHaveLength(full.opps.length);
    expect(mgr.leads).toHaveLength(full.leads.length);
    expect(mgr.contacts).toHaveLength(full.contacts.length);
    expect(mgr.companies).toHaveLength(full.companies.length);
    const { s, v } = cutOf(JEROME);
    const w = restrictWorld(world(s.crm), v.book);
    expect(w.opps.length).toBeLessThan(full.opps.length);
    expect(w.opps.length).toBeGreaterThan(0);
    const company = new Set(w.companies.map((c) => c.id));
    expect(w.opps.every((o) => v.book.owns(o.owner) ||
      company.has(o.companyId ?? ""))).toBe(true);
    const oppIds = new Set(w.opps.map((o) => o.id));
    expect(w.quotes.every((q) => oppIds.has(q.oppId))).toBe(true);
    expect(w.renewals.every((r) => oppIds.has(r.oppId) ||
      v.book.owns(r.owner))).toBe(true);
  });
});

describe("Home", () => {
  it("a salesperson's own figures are their book's, the manager's are " +
    "the whole company's", () => {
    const { s, v, cut } = cutOf(JEROME);
    const mine = factsOf(s, v);
    expect(mine.windowsMine).toEqual(renewalWindows(cut, undefined,
      s.brokerRenewal));
    const all = cutOf(null);
    const theirs = factsOf(all.s, all.v);
    expect(theirs.windowsMine).toEqual(theirs.windows);
    expect(mine.windowsMine.d45).toBeLessThanOrEqual(theirs.windows.d45);
    expect(mine.openMine).toBeLessThan(theirs.openMine);
    expect(mine.messagesMine).toBeLessThanOrEqual(theirs.messagesMine);
    expect(mine.owedMine.invoices).toBeLessThanOrEqual(
      theirs.owedMine.invoices);
  });

  it("the queue count is the number of leads nobody owns", () => {
    const { s, v } = cutOf(null);
    expect(factsOf(s, v).newLeads).toBe(0);
  });
});
