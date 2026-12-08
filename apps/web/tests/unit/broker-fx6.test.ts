import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { activateWorkforce, jobLabel } from "@payroll/demo-data/workforce";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { buildLedger } from "../../src/ledger/derive";
import { accountOf, accountsFor, factsOf } from "../../src/ledger/accounts";
import { sourcesOf } from "../../src/ledger/sources";
import { buildBrokerBook } from "../../src/broker-premiums/source";
import { agedPremium, bridgeOf } from "../../src/broker-premiums/aged";
import { booksOf, cashByLine, NO_PREM } from "../../src/broker-premiums/world";
import { accountsOf, remitLines, remittanceFrom, openLinesOf }
  from "../../src/broker-insurers/model";
import { BKREMIT_INITIAL, reduceBkRemit } from
  "../../src/broker-insurers/state";
import { W as INS } from "../../src/broker-insurers/words";
import { W as COM } from "../../src/broker-commission/words";
import { statements } from "../../src/commissions/source";
import { OUTSIDE } from "../../src/commissions/outside";
import { placeArea } from "../../src/nav/broker-places";
import { ALL_AREAS } from "../../src/nav/areas";
import { roleAllows } from "../../src/nav/registry";
import { maySeePerformance } from "../../src/broker-paycom/access";
import { BROKER_SEAT_LABELS } from "../../src/nav/seats-broker";

const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
const WHO = { name: "Sahra Demo Insurance Brokers", nameAr: "x",
  emirate: "Dubai" };
const as = async (id: "sahra" | "zarqan"): Promise<void> => {
  const { setTenantConfig } = await import("../../src/tenant/tenant");
  setTenantConfig(config(id));
};
afterEach(async () => {
  const { setTenantConfig } = await import("../../src/tenant/tenant");
  setTenantConfig(null);
  activateWorkforce("default");
});

const ledgerOf = (s: DemoState) => buildLedger(sourcesOf(
  buildDemoSource().at(s.ibans), s, buildExtrasSource(), buildPayView()));
const sum = (ls: readonly { account: string; debit: bigint;
  credit: bigint }[], code: string): bigint => ls.filter((l) =>
  l.account === code).reduce((n, l) => n + l.debit - l.credit, 0n);

describe("FX6 #5: aged receivables read the premium invoices", () => {
  const books = booksOf(buildBrokerBook(), NO_PREM);

  it("the aging total is the premium book's outstanding", () => {
    const age = agedPremium(books);
    const cash = cashByLine(books).reduce((n, r) => n + r.outstanding, 0n);
    expect(age.total).toBe(cash);
    expect(age.total).toBe(11_581_093n);
    expect(age.rows.reduce((n, r) => n + r.total, 0n)).toBe(age.total);
    for (const r of age.rows) {
      expect(Object.values(r.by).reduce((n, v) => n + v, 0n))
        .toBe(r.total);
    }
  });

  it("the overdue premium is the same six invoices, 45,659.25", () => {
    expect(books.pastDue).toHaveLength(6);
    expect(books.pastDue.reduce((n, x) => n + x.owed, 0n))
      .toBe(4_565_925n);
  });

  it("the bridge adds the aging total to account 1310", async () => {
    await as("sahra");
    const age = agedPremium(books);
    const led = ledgerOf({ ...INITIAL } as DemoState);
    const bridge = bridgeOf(age.total, led.journals);
    const all = led.journals.flatMap((j) => j.lines);
    expect(bridge.ledger).toBe(sum(all, "1310"));
    expect(bridge.ledger).toBe(11_514_894n);
    expect(bridge.credits).toBe(-4_595_659n);
    expect(bridge.commission).toBe(1_291_960n);
    expect(bridge.opening).toBe(3_237_500n);
    expect(bridge.other).toBe(0n);
    expect(bridge.outstanding + bridge.credits + bridge.commission +
      bridge.opening + bridge.other).toBe(bridge.ledger);
  });
});

describe("FX6 #6: the insurer pages and the books agree", () => {
  const books = booksOf(buildBrokerBook(), NO_PREM);
  const lines = remitLines(books);

  it("the Demo history is named plainly and is not in the books", () => {
    expect(INS.historyCol).toBe("Remitted before October: Demo history, " +
      "not in these books");
    expect(INS.earlier).toBe(INS.historyCol);
    const a = accountsOf(lines, []);
    expect(a.every((x) => x.inBooks === 0n)).toBe(true);
    expect(a.reduce((n, x) => n + x.history.collected, 0n))
      .toBe(a.reduce((n, x) => n + x.remitted, 0n));
  });

  it("nothing says commission is kept back", () => {
    const words = JSON.stringify([INS, COM]).toLowerCase();
    expect(words).not.toMatch(/commission kept|kept commission/);
  });

  it("a released remittance is in the ledger for the same amount",
    async () => {
      await as("sahra");
      const a0 = accountsOf(lines, []).find((x) => x.months.length > 0)!;
      const ls = openLinesOf(lines, [], a0.insurer.id, a0.months[0]!);
      const stamp = { by: "p1", role: "finance_officer" as never,
        on: "2026-10-27" };
      let s = reduceBkRemit(BKREMIT_INITIAL, { type: "bkremit-prepare",
        insurerId: a0.insurer.id, month: a0.months[0]!,
        figures: remittanceFrom(ls), stamp });
      s = reduceBkRemit(s, { type: "bkremit-release", id: "rm-001",
        stamp: { ...stamp, by: "p2" } });
      const a1 = accountsOf(lines, s.bkRemit.list)
        .find((x) => x.insurer.id === a0.insurer.id)!;
      const led = ledgerOf({ ...INITIAL, bkRemit: s.bkRemit } as
        DemoState);
      const posted = led.journals.filter((j) =>
        j.source === "broker-remittance")
        .flatMap((j) => j.lines);
      expect(a1.inBooks).toBeGreaterThan(0n);
      expect(sum(posted, "2010")).toBe(a1.inBooks);
      expect(-sum(posted, "1010")).toBe(a1.inBooks);
      expect(a1.remitted).toBe(a1.history.collected + a1.inBooks);
    });
});

describe("FX6 #11: commission on the statements is not cash received", () => {
  it("says so in words", () => {
    expect(COM.receivedThisMonth).toBe("Commission on the statements");
    expect(COM.received).toBe("On the statement");
    expect(COM.markReceived).toBe("Mark commission as received");
  });
  it("income account 4010 reads Commission and fee income for a broker",
    async () => {
      await as("sahra");
      expect(accountOf("4010")?.name).toBe("Commission and fee income");
      expect(accountsFor("B").find((a) => a.code === "4010")?.name)
        .toBe("Commission and fee income");
      expect(factsOf("B").find((a) => a.code === "4010")?.name)
        .toBe("Commission and fee income");
    });
  it("the bank keeps Sales on 4010", async () => {
    await as("zarqan");
    expect(accountOf("4010")?.name).toBe("Sales");
    expect(factsOf("B").find((a) => a.code === "4010")?.name).toBe("Sales");
  });
});

describe("FX6 #13: the outside agents are labelled for a broker", () => {
  it("the brokers carry Demo, the bank's list is untouched", async () => {
    await as("sahra");
    const own = statements(30).filter((x) => x.payee.kind === "broker");
    expect(own.length).toBeGreaterThan(0);
    for (const x of own) expect(x.payee.name).toMatch(/Demo/);
    await as("zarqan");
    expect(statements(30).some((x) => x.payee.name ===
      "Gulf Shield Brokers")).toBe(true);
  });
  it("the pages are labelled Outside agents (Demo)", async () => {
    await as("sahra");
    const label = (id: string): string => placeArea(
      ALL_AREAS.find((a) => a.id === id)!).label.en;
    expect(label("commissions.statements")).toBe(OUTSIDE.statements);
    expect(OUTSIDE.statements).toBe("Outside agents (Demo)");
    expect(label("commissions.clawbacks")).toMatch(/\(Demo\)$/);
    expect(OUTSIDE.note).toMatch(/separate from the insurer statements/);
    await as("zarqan");
    expect(placeArea(ALL_AREAS.find((a) =>
      a.id === "commissions.statements")!).label.en)
      .toBe("Agent commission");
  });
});

describe("FX6 #14: one title per person, the right seats", () => {
  it("the broker says Office manager and Sales team manager", () => {
    activateWorkforce("broker", WHO);
    expect(jobLabel("branch-manager")).toBe("Office manager");
    expect(jobLabel("operations-manager")).toBe("Sales team manager");
    expect(BROKER_SEAT_LABELS.branch_manager).toBe("Office manager");
    activateWorkforce("default");
    expect(jobLabel("branch-manager")).toBe("Branch manager");
    expect(jobLabel("operations-manager")).toBe("Operations manager");
  });
  it("producer performance opens for the principal broker and the " +
    "sales team manager only", async () => {
    await as("sahra");
    const seat = (role: "gm" | "manager" | "hr" | "employee",
      grants: string[]) => ({ role, seatGrants: grants }) as never;
    expect(maySeePerformance(seat("gm", []))).toBe(true);
    expect(maySeePerformance(seat("manager", []))).toBe(true);
    expect(maySeePerformance(seat("manager", ["branch_manager"])))
      .toBe(false);
    expect(maySeePerformance(seat("hr", []))).toBe(false);
    expect(maySeePerformance(seat("employee", ["finance_officer"])))
      .toBe(false);
    const area = placeArea(ALL_AREAS.find((a) =>
      a.id === "broker-paycom.performance")!);
    const may = (role: "gm" | "manager", grants: string[]): boolean =>
      roleAllows(area, { role, grants } as never);
    expect(may("gm", [])).toBe(true);
    expect(may("manager", [])).toBe(true);
    expect(may("manager", ["branch_manager"])).toBe(false);
  });
});
