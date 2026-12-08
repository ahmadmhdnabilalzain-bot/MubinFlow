import { SALESPEOPLE, SLOT_EMP } from "../../src/broker-book/staff";
import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { staffNames } from "../../src/demo/data/by-workforce";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { buildLedger, type Journal } from "../../src/ledger/derive";
import { sourcesOf } from "../../src/ledger/sources";
import { setTenantConfig } from "../../src/tenant/tenant";
import {
  checkAll, payeeStatements,
} from "../../src/broker-commission/model";
import { commissionPostings } from "../../src/broker-commission/postings";
import { brokerBook, SLOT_TARGETS } from
  "../../src/broker-commission/source";
import {
  attainment, commissionLines, linesOf, PAY_SLOTS, performance,
  totalOf,
} from "../../src/broker-paycom/model";
import { payComPostings } from "../../src/broker-paycom/postings";
import { applyCommission } from "../../src/broker-paycom/run";
import { brokerPayComAudit } from "../../src/broker-paycom/audit";
import {
  BROKER_PAYCOM_INITIAL, reduceBrokerPayCom,
} from "../../src/broker-paycom/state";

const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
afterEach(() => setTenantConfig(null));

const book = brokerBook();
const cs = checkAll(book, {});
const lines = linesOf(book, cs);
const stamp = { by: "emp-025", role: "hr", on: "2026-10-27" };
const added = (): DemoState => reduce({ ...INITIAL }, { type: "bpc-add",
  month: "2026-10", lines, stamp });

const PINNED: Record<string, bigint> = { "PR-01": 236_364n,
  "PR-02": 183_050n, "PR-03": 161_159n, "AH-01": 81_400n,
  "AH-02": 92_771n };

describe("split to pay line", () => {
  it("one line per person, the split amount, five different people", () => {
    expect(lines.map((l) => l.slot)).toEqual([...PAY_SLOTS]);
    for (const l of lines) {
      expect(BigInt(l.amount), l.slot).toBe(PINNED[l.slot]);
      expect(l.employeeId).toBe(SLOT_EMP[l.slot]);
      const seat = SALESPEOPLE.find((s) => s.slot === l.slot)!;
      expect(l.employeeId).toBe(seat.emp);
    }
    expect(new Set(lines.map((l) => l.employeeId)).size).toBe(5);
  });

  it("each line is what the split page shows for that person", () => {
    const by = new Map(payeeStatements(book, cs).map((p) =>
      [p.payee, p]));
    for (const l of lines) {
      const p = by.get(l.slot)!;
      expect(BigInt(l.amount)).toBe(p.total);
      expect(l.lines).toBe(p.lines.length);
    }
    expect(commissionLines(payeeStatements(book, cs))).toEqual(lines);
  });

  it("the totals are 7,547.44, the five people's shares", () => {
    expect(totalOf(lines)).toBe(754_744n);
  });

  it("the five are real people of the broker roster", () => {
    setTenantConfig(config("sahra"));
    const names = staffNames();
    for (const l of lines) {
      const n = Number(l.employeeId.slice(4));
      expect(names[n - 1], l.slot).toBeTruthy();
    }
  });
});

describe("the pay run", () => {
  it("moves by exactly the commission, deductions do not move", () => {
    setTenantConfig(config("sahra"));
    const d = buildRunSource().at({});
    const e = applyCommission(d, lines);
    expect(e.totals.net).toBe(d.totals.net + 754_744n);
    expect(e.totals.gross).toBe(d.totals.gross + 754_744n);
    expect(e.totals.deductions).toBe(d.totals.deductions);
    expect(e.totals.headcount).toBe(d.totals.headcount);
    for (const l of lines) {
      const was = d.people.find((p) => p.id === l.employeeId)!;
      const now = e.people.find((p) => p.id === l.employeeId)!;
      expect(now.net, l.slot).toBe(was.net + BigInt(l.amount));
      expect(now.gross).toBe(was.gross + BigInt(l.amount));
    }
    const others = e.people.filter((p) => !(l2 => l2.has(p.id))(
      new Set(lines.map((l) => l.employeeId))));
    for (const p of others) {
      expect(p).toBe(d.people.find((x) => x.id === p.id));
    }
  });

  it("the run's working still adds up with the commission in it", () => {
    setTenantConfig(config("sahra"));
    const e = applyCommission(buildRunSource().at({}), lines);
    for (const id of ["run:gross", "run:net"]) {
      const x = e.explain[id]!;
      const tot = x.steps.filter((s) => s.op === "total").at(-1)!;
      expect(tot.value).toEqual(x.result.value);
    }
  });

  it("the bank's pay run is the same object, figures unchanged", () => {
    setTenantConfig(config("zarqan"));
    const d = buildRunSource().at({});
    expect(applyCommission(d, null)).toBe(d);
    expect(applyCommission(d, [])).toBe(d);
    expect(d.totals.net).toBe(93_373_094n);
    expect(d.totals.gross).toBe(93_868_094n);
  });
});

describe("the reducer", () => {
  it("adds once, undoes, and ignores an empty add", () => {
    const s = BROKER_PAYCOM_INITIAL;
    const a = reduceBrokerPayCom(s, { type: "bpc-add", month: "2026-10",
      lines, stamp });
    expect(a.brokerPayCom.added?.lines).toEqual(lines);
    expect(reduceBrokerPayCom(a, { type: "bpc-add", month: "2026-10",
      lines: [], stamp })).toBe(a);
    expect(reduceBrokerPayCom(s, { type: "bpc-add", month: "2026-10",
      lines: [], stamp })).toBe(s);
    expect(reduceBrokerPayCom(a, { type: "bpc-undo" }).brokerPayCom.added)
      .toBeNull();
    expect(reduceBrokerPayCom(s, { type: "bpc-undo" })).toBe(s);
  });

  it("is audited without an amount", () => {
    const c = { who: "HR", make: (code: string, area: string, subject:
    object, text: string) => ({ code, area, subject, text }) } as never;
    const a = brokerPayComAudit({ type: "bpc-add", month: "2026-10",
      lines, stamp }, c) as unknown as { text: string };
    expect(a.text).toContain("5 people");
    expect(a.text).not.toMatch(/\d{3},\d{3}|AED/);
  });
});

describe("the ledger posts the cost once", () => {
  const src = buildDemoSource();
  const x = buildExtrasSource();
  const pay = buildPayView();
  const js = (s: DemoState): Journal[] => {
    setTenantConfig(config("sahra"));
    return buildLedger(sourcesOf(src.at(s.ibans), s, x, pay)).journals;
  };
  const net = (j: Journal[], acct: string): bigint => j.flatMap((x2) =>
    x2.lines).filter((l) => l.account === acct).reduce((n, l) =>
    n + BigInt(l.debit) - BigInt(l.credit), 0n);

  it("the pay run clears the accrual and books no second expense", () => {
    const before = js({ ...INITIAL });
    const after = js(added());
    expect(after.some((j) => j.id === "broker:paycom:2026-10")).toBe(true);
    expect(before.some((j) => j.id === "broker:paycom:2026-10"))
      .toBe(false);
    // The expense is the statements' own accrual: the same either way.
    expect(net(after, "6420")).toBe(net(before, "6420"));
    // The accrual owed to the people is cleared by the pay run's journal.
    expect(net(after, "2020") - net(before, "2020")).toBe(754_744n);
    // The payable the pay file owes rises by the same sum.
    expect(net(after, "2110") - net(before, "2110")).toBe(-754_744n);
  });

  it("its journal balances and sits beside the statements' shares", () => {
    const [p] = payComPostings(added());
    const d = p!.lines.reduce((n, l) => n + l.debit, 0n);
    const c = p!.lines.reduce((n, l) => n + l.credit, 0n);
    expect(d).toBe(c);
    expect(d).toBe(754_744n);
    const shares = commissionPostings(book, cs, {}).filter((q) =>
      q.id.startsWith("broker:com:shares:"));
    const owed = shares.flatMap((q) => q.lines).filter((l) =>
      l.account === "2020").reduce((n, l) => n + l.credit, 0n);
    expect(owed).toBe(754_744n);
  });

  it("taking the commission back removes the journal", () => {
    const back = reduce(added(), { type: "bpc-undo" });
    expect(js(back).some((j) => j.id.startsWith("broker:paycom")))
      .toBe(false);
  });

  it("the bank's ledger has no commission journal", () => {
    setTenantConfig(config("zarqan"));
    expect(payComPostings(INITIAL)).toEqual([]);
    const ids = buildLedger(sourcesOf(src.at({}), added(), x, pay))
      .journals.map((j) => j.id);
    expect(ids.filter((i) => i.startsWith("broker:"))).toEqual([]);
  });
});

describe("performance", () => {
  const rows = (paid: { slot: never; amount: number }[] = []) =>
    performance(book, payeeStatements(book, cs), SLOT_TARGETS, paid);

  it("one row per person with the split as commission earned", () => {
    const r = rows();
    expect(r.map((x) => x.slot)).toEqual([...PAY_SLOTS]);
    for (const x of r) expect(x.earned).toBe(PINNED[x.slot]);
    expect(r.reduce((n, x) => n + x.earned, 0n)).toBe(754_744n);
  });

  it("counts policies of the month and the year, never more than the book",
    () => {
      for (const x of rows()) {
        expect(x.soldYtd).toBeGreaterThanOrEqual(x.soldMonth);
        expect(x.keptYtd).toBeGreaterThanOrEqual(x.keptMonth);
        expect(x.premiumYtd).toBeGreaterThanOrEqual(x.premiumMonth);
        expect(x.premiumMonth).toBeGreaterThan(0n);
      }
    });

  it("commission paid is what pay has taken, nothing before", () => {
    expect(rows().every((x) => x.paid === 0n)).toBe(true);
    const paid = rows(lines as never).map((x) => x.paid);
    expect(paid.map(BigInt)).toEqual(lines.map((l) => BigInt(l.amount)));
  });

  it("a target reached shows as whole percent", () => {
    expect(attainment(5_000n as never, 10_000n as never)).toBe(50);
    expect(attainment(1n as never, 0n as never)).toBe(0);
  });
});
