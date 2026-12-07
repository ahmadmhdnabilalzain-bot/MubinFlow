import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { buildLedger, sumsOf, trialOf, type Journal }
  from "../../src/ledger/derive";
import { sourcesOf } from "../../src/ledger/sources";
import { setTenantConfig } from "../../src/tenant/tenant";
import { paidWithVat } from "../../src/broker-commission/postings";
import { brokerageInvoices, checkAll, incomeSummary, splitTie, payeeStatements,
  totalsOf } from "../../src/broker-commission/model";
import { brokerBook } from "../../src/broker-commission/source";
import { buildBrokerBook } from "../../src/broker-premiums/source";
import { booksOf, NO_PREM, pastDueRows } from "../../src/broker-premiums/world";
import { accountsOf, openLinesOf, remitLines, remittanceFrom }
  from "../../src/broker-insurers/model";

/**
 * BK1F: commission is earned and settled once. Insurers pay commission
 * on their statements, so a released remittance is Dr 2010 / Cr 1010
 * for the full premium and posts nothing to 4010 or 2310.
 */
const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
afterEach(() => setTenantConfig(null));

const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const sourcesFor = (s: DemoState) =>
  sourcesOf(src.at(s.ibans), s, x, pay);
const ledgerOf = (s: DemoState): Journal[] => {
  setTenantConfig(config("sahra"));
  return buildLedger(sourcesFor(s)).journals;
};

const book = brokerBook();
const cs = checkAll(book, {});
const books = booksOf(buildBrokerBook(), NO_PREM);
const lines = remitLines(books);
const sid = "stm-najma-2026-10";
const najma = "ins-najma";
const stampOf = (by: string) =>
  ({ by, role: "gm" as never, on: "2026-10-27" });

type Step = (s: DemoState) => DemoState;
const sign: Step = (s) => reduce(s, { type: "broker-com-sign",
  statementId: sid, stamp: stampOf("p1") });
const receive: Step = (s) => reduce(s, { type: "broker-com-receive",
  statementId: sid, stamp: stampOf("p1") });
const month = accountsOf(lines, []).find((a) => a.insurer.id === najma)!
  .months[0]!;
const ls = openLinesOf(lines, [], najma, month);
const prepare: Step = (s) => reduce(s, { type: "bkremit-prepare",
  insurerId: najma, month, figures: remittanceFrom(ls),
  stamp: stampOf("p1") });
const release: Step = (s) => reduce(s, { type: "bkremit-release",
  id: "rm-001", stamp: stampOf("p2") });
const run = (steps: Step[]): DemoState =>
  steps.reduce((s, f) => f(s), { ...INITIAL } as DemoState);

/** Every order of the two chains (sign, receive) and (prepare, release). */
const ORDERS: [string, Step[]][] = [
  ["statement first", [sign, receive, prepare, release]],
  ["remittance first", [prepare, release, sign, receive]],
  ["interleaved 1", [sign, prepare, receive, release]],
  ["interleaved 2", [sign, prepare, release, receive]],
  ["interleaved 3", [prepare, sign, receive, release]],
  ["interleaved 4", [prepare, sign, release, receive]]];

/** Debit minus credit on one account over some journals. */
const net = (js: readonly Journal[], code: string): bigint =>
  js.flatMap((j) => j.lines).filter((l) => l.account === code)
    .reduce((n, l) => n + l.debit - l.credit, 0n);
const touches = (j: Journal, code: string): boolean =>
  j.lines.some((l) => l.account === code);

describe("commission is earned once", () => {
  const inv = brokerageInvoices(cs);
  const baseline = ledgerOf({ ...INITIAL } as DemoState);

  it.each(ORDERS)("4010 and 2310 hold the statement once: %s",
    (_name, steps) => {
      const js = ledgerOf(run(steps));
      expect(js.filter((j) => j.source === "broker-remittance"))
        .toHaveLength(1);
      expect(js.filter((j) => j.source === "broker-commission-received"))
        .toHaveLength(1);
      // The statement's own journal: its commission and its VAT, once.
      const earned = js.filter((j) => j.id === `broker:com:earned:${sid}`);
      expect(earned).toHaveLength(1);
      const own = inv.find((i) => i.no.includes("NAJMA"))!;
      expect(-net(earned, "4010")).toBe(own.net);
      expect(-net(earned, "2310")).toBe(own.vat);
      // Across every statement: the commission invoices, once each.
      const com = js.filter((j) => j.id.startsWith("broker:com:earned:"));
      expect(com).toHaveLength(cs.length);
      expect(-net(com, "4010")).toBe(inv.reduce((n, i) => n + i.net, 0n));
      expect(-net(com, "2310")).toBe(inv.reduce((n, i) => n + i.vat, 0n));
      // The remittance touches neither income nor output VAT.
      for (const j of js.filter((q) => q.source === "broker-remittance")) {
        expect(touches(j, "4010")).toBe(false);
        expect(touches(j, "2310")).toBe(false);
      }
      // So the ledger's 4010 and 2310 did not move for the release.
      expect(net(js, "4010")).toBe(net(baseline, "4010"));
      expect(net(js, "2310")).toBe(net(baseline, "2310"));
    });

  it("the release moves only 2010 and 1010, by the full premium", () => {
    const before = ledgerOf(run([sign, receive]));
    const after = ledgerOf(run([sign, receive, prepare, release]));
    const paid = ls.reduce((n, l) => n + l.collected, 0n);
    expect(paid).toBeGreaterThan(0n);
    expect(net(after, "2010") - net(before, "2010")).toBe(paid);
    expect(net(after, "1010") - net(before, "1010")).toBe(-paid);
    for (const code of ["4010", "2310", "1310"]) {
      expect(net(after, code), code).toBe(net(before, code));
    }
  });
});

describe("cash is receipts plus commission less remittance", () => {
  const brokerCash = (js: readonly Journal[]): bigint =>
    net(js.filter((j) => j.id.startsWith("broker:")), "1010");
  const clientReceipts = books.book.payments
    .reduce((n, p) => n + p.amountFils, 0n) +
    books.receipts.reduce((n, r) => n + r.amount, 0n);

  it.each(ORDERS)("1010 = receipts + commission received - remitted: %s",
    (_name, steps) => {
      const js = ledgerOf(run(steps));
      const got = paidWithVat(cs.find((c) => c.statement.id === sid)!);
      const out = ls.reduce((n, l) => n + l.collected, 0n);
      expect(brokerCash(js)).toBe(clientReceipts + got - out);
    });

  it("with nothing released or received, cash is the receipts", () => {
    expect(brokerCash(ledgerOf({ ...INITIAL } as DemoState)))
      .toBe(clientReceipts);
  });
});

describe("premium payable nets to zero once remitted", () => {
  it("a fully paid invoice: issue Cr 2010 less the remittance is nil",
    () => {
      const done = books.invoices.filter((v) => {
        const mine = lines.filter((l) => l.kind === "receipt");
        return v.inv.kind === "premium" && !v.credit && v.owed === 0n &&
          v.inv.policyId !== undefined && mine.length > 0;
      });
      // Per policy with one fully paid premium invoice whose receipts
      // all fall in an open month: its net premium is exactly what a
      // remittance of those lines pays.
      const open = "2026-10";
      let checked = 0;
      for (const v of done) {
        const mine = lines.filter((l) => l.kind === "receipt" &&
          l.policyId === v.inv.policyId);
        const all = books.invoices.filter((q) =>
          q.inv.policyId === v.inv.policyId && q.inv.kind !== "broker_fee");
        if (all.length !== 1 || mine.length === 0 ||
          mine.some((l) => l.date.slice(0, 7) < open)) continue;
        const total = mine.reduce((n, l) => n + l.collected, 0n);
        expect(total, v.inv.invoiceNo).toBe(v.inv.netFils);
        checked += 1;
      }
      expect(checked).toBeGreaterThan(0);
    });

  it("every open month released: each insurer owes nothing more", () => {
    let s = { ...INITIAL } as DemoState;
    const before = accountsOf(lines, []);
    let n = 0;
    for (const a of before) {
      for (const m of a.months) {
        const ls2 = openLinesOf(lines, s.bkRemit.list, a.insurer.id, m);
        if (ls2.length === 0) continue;
        s = reduce(s, { type: "bkremit-prepare", insurerId: a.insurer.id,
          month: m, figures: remittanceFrom(ls2), stamp: stampOf("p1") });
        n += 1;
        s = reduce(s, { type: "bkremit-release",
          id: `rm-${String(n).padStart(3, "0")}`, stamp: stampOf("p2") });
      }
    }
    expect(n).toBeGreaterThan(0);
    for (const a of accountsOf(lines, s.bkRemit.list)) {
      expect(a.toRemit, a.insurer.id).toBe(0n);
    }
    // The ledger's 2010 moved by exactly what was collected, no more.
    const js = ledgerOf(s);
    const out = js.filter((j) => j.source === "broker-remittance");
    const open = lines.filter((l) => l.date.slice(0, 7) >= "2026-10");
    expect(net(out, "2010")).toBe(open.reduce((t, l) => t + l.collected,
      0n));
    expect(net(out, "1010")).toBe(-net(out, "2010"));
  });
});

describe("the books balance", () => {
  it.each(ORDERS)("trial balance balances: %s", (_name, steps) => {
    const s = run(steps);
    const js = ledgerOf(s);
    const sums = sumsOf(js);
    expect(sums.reduce((n, a) => n + a.debit, 0n))
      .toBe(sums.reduce((n, a) => n + a.credit, 0n));
    expect(trialOf(js, sourcesFor(s).mode, true).balanced).toBe(true);
    for (const j of js) {
      expect(j.lines.reduce((n, l) => n + l.debit, 0n), j.id)
        .toBe(j.lines.reduce((n, l) => n + l.credit, 0n));
    }
  });
});

describe("with nothing released, every pinned figure is unchanged", () => {
  it("overdue AED 45,659.25 across 6 invoices", () => {
    const rows = pastDueRows(buildBrokerBook());
    expect(rows).toHaveLength(6);
    expect(rows.reduce((n, r) => n + r.owed, 0n)).toBe(4_565_925n);
  });

  it("commission received, expected, splits and VAT", () => {
    const t = totalsOf(cs);
    expect(t.received).toBe(1_231_518n);
    expect(t.expected).toBe(1_230_438n);
    const tie = splitTie(cs, payeeStatements(book, cs));
    expect(tie.people + tie.house).toBe(1_161_138n);
    expect(incomeSummary(book, cs).vat).toBe(62_022n);
  });

  it("no remittance journal exists until one is released", () => {
    const base = { ...INITIAL } as DemoState;
    expect(ledgerOf(base).some((j) => j.source === "broker-remittance"))
      .toBe(false);
    expect(ledgerOf(prepare(base)).some((j) =>
      j.source === "broker-remittance")).toBe(false);
  });
});
