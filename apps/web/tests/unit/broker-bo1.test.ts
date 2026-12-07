import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { accountsFor } from "../../src/ledger/accounts";
import { listTotal } from "../../src/ledger/bits";
import { buildLedger, type Journal } from "../../src/ledger/derive";
import { sourcesOf } from "../../src/ledger/sources";
import { WORDS } from "../../src/ledger/words";
import { setTenantConfig } from "../../src/tenant/tenant";
import { BROKER_ACCOUNTS, balanced } from
  "../../src/broker-commission/chart";
import { commissionPostings, brokerCommissionHook, paidWithVat } from
  "../../src/broker-commission/postings";
import {
  checkAll, incomeSummary, monthJournal, overpaid, payeeStatements,
  RESOLUTION_ACTION, splitTie, stepsFor,
} from "../../src/broker-commission/model";
import { brokerBook } from "../../src/broker-commission/source";
import { reduceBrokerCom, BROKER_COM_INITIAL, type BrokerComSlice }
  from "../../src/broker-commission/state";
import { brokerComAudit } from "../../src/broker-commission/audit";

const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
afterEach(() => setTenantConfig(null));

const book = brokerBook();
const cs = checkAll(book, {});
const stamp = { by: "p1", role: "gm", on: "2026-10-27" };
const start = (): DemoState => ({ ...INITIAL });
const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const ledgerOf = (s: DemoState) =>
  buildLedger(sourcesOf(src.at(s.ibans), s, x, pay));

describe("commission journals", () => {
  it("balance, one set per statement, in the ledger's own chart", () => {
    const posts = commissionPostings(book, cs, {});
    expect(posts.length).toBeGreaterThanOrEqual(cs.length * 2);
    const chart = new Set(accountsFor("B").map((a) => a.code));
    for (const p of posts) {
      const d = p.lines.reduce((n, l) => n + l.debit, 0n);
      const c = p.lines.reduce((n, l) => n + l.credit, 0n);
      expect(d, p.id).toBe(c);
      for (const l of p.lines) expect(chart.has(l.account), l.account)
        .toBe(true);
    }
    expect(new Set(posts.map((p) => p.id)).size).toBe(posts.length);
  });

  it("the VAT page and the ledger use one set of account codes", () => {
    const inc = incomeSummary(book, cs);
    const month = monthJournal(cs, payeeStatements(book, cs),
      inc.feeInvoices);
    expect(balanced(month)).toBe(true);
    const codes = new Set(BROKER_ACCOUNTS.map((a) => a.code));
    for (const l of month) expect(codes.has(l.account)).toBe(true);
    const ledgerCodes = new Set(commissionPostings(book, cs, {})
      .flatMap((p) => p.lines.map((l) => l.account)));
    for (const c of ledgerCodes) expect(codes.has(c), c).toBe(true);
    expect(month.every((l) => !l.account.startsWith("BK-"))).toBe(true);
  });

  it("the VAT lines of the month's journal add up to the month's VAT", () => {
    const inc = incomeSummary(book, cs);
    const month = monthJournal(cs, payeeStatements(book, cs),
      inc.feeInvoices);
    const vat = month.filter((l) => l.account === "2310")
      .reduce((n, l) => n + l.credit, 0n);
    expect(vat).toBe(inc.vat);
  });

  it("the fee on the VAT page is a real invoice", () => {
    const inc = incomeSummary(book, cs);
    expect(inc.feeInvoices.length).toBeGreaterThan(0);
    for (const f of inc.feeInvoices) {
      expect(f.invoiceNo).toMatch(/^INV-/);
    }
    expect(inc.feeNet).toBe(inc.feeInvoices
      .reduce((n, f) => n + f.netFils, 0n));
  });

  it("the received journal needs the mark and is Dr cash, Cr receivable",
    () => {
      const none = commissionPostings(book, cs, {});
      expect(none.some((p) => p.id.includes(":received:"))).toBe(false);
      const c = cs[0]!;
      const some = commissionPostings(book, cs, { [c.statement.id]: stamp });
      const got = some.find((p) => p.id ===
        `broker:com:received:${c.statement.id}`)!;
      expect(got.source).toBe("broker-commission-received");
      expect(got.date).toBe("2026-10-27");
      expect(got.lines).toEqual([
        { account: "1010", debit: paidWithVat(c), credit: 0n },
        { account: "1310", debit: 0n, credit: paidWithVat(c) }]);
    });
});

describe("a bank tenant gets no commission journal", () => {
  it("the hook returns nothing, and the bank ledger holds none", () => {
    setTenantConfig(config("zarqan"));
    expect(brokerCommissionHook(start())).toEqual([]);
    const ids = ledgerOf(start()).journals.map((j) => j.id);
    expect(ids.filter((i) => i.startsWith("broker:"))).toEqual([]);
  });
});

describe("the broker's ledger", () => {
  const journals = (s: DemoState): Journal[] => {
    setTenantConfig(config("sahra"));
    return ledgerOf(s).journals;
  };

  it("labels premium and commission journals with broker words", () => {
    const js = journals(start());
    const sources = new Set(js.map((j) => j.source));
    for (const k of ["broker-invoice", "broker-receipt", "broker-credit",
      "broker-commission", "broker-shares"] as const) {
      expect(sources.has(k), k).toBe(true);
    }
    expect(js.some((j) => j.source === "supplier" &&
      j.id.startsWith("broker:"))).toBe(false);
    for (const k of sources) {
      if (!k.startsWith("broker-")) continue;
      const w = WORDS[`source.${k}` as keyof typeof WORDS];
      expect(w[0]).not.toMatch(/supplier/i);
    }
  });

  it("every broker journal balances to the fil", () => {
    for (const j of journals(start())) {
      if (!j.source.startsWith("broker-")) continue;
      const d = j.lines.reduce((n, l) => n + l.debit, 0n);
      const c = j.lines.reduce((n, l) => n + l.credit, 0n);
      expect(d, j.id).toBe(c);
    }
  });

  it("a credit note is negative on the list, an invoice positive", () => {
    const js = journals(start());
    const credit = js.find((j) => j.source === "broker-credit")!;
    const inv = js.find((j) => j.source === "broker-invoice")!;
    expect(listTotal(credit)).toBe(-credit.total);
    expect(listTotal(credit) < 0n).toBe(true);
    expect(listTotal(inv)).toBe(inv.total);
  });

  it("commission earned and the producer shares are posted", () => {
    const js = journals(start());
    const earned = js.filter((j) => j.source === "broker-commission");
    expect(earned.length).toBe(cs.length);
    const e = earned[0]!;
    expect(e.lines.map((l) => l.account).sort())
      .toEqual(["1310", "2310", "4010"]);
    expect(js.filter((j) => j.source === "broker-shares").length)
      .toBeGreaterThan(0);
  });

  it("marking received posts the journal, taking it back removes it", () => {
    const sid = cs[0]!.statement.id;
    // Signed first, then received.
    let s = start();
    const mark = (a: Parameters<typeof reduceBrokerCom>[1]) => {
      s = reduceBrokerCom(s as DemoState & BrokerComSlice, a) as DemoState;
    };
    mark({ type: "broker-com-receive", statementId: sid, stamp });
    expect(journals(s).some((j) => j.source ===
      "broker-commission-received")).toBe(false);
    mark({ type: "broker-com-sign", statementId: sid, stamp });
    mark({ type: "broker-com-receive", statementId: sid, stamp });
    expect(journals(s).filter((j) => j.source ===
      "broker-commission-received").length).toBe(1);
    mark({ type: "broker-com-unreceive", statementId: sid });
    expect(journals(s).some((j) => j.source ===
      "broker-commission-received")).toBe(false);
  });
});

describe("the received step", () => {
  const base = (): BrokerComSlice => ({ ...BROKER_COM_INITIAL });

  it("only a signed-off statement can be marked received, once", () => {
    const sid = "stm-x";
    const a = reduceBrokerCom(base(), { type: "broker-com-receive",
      statementId: sid, stamp });
    expect(a.brokerComRecv[sid]).toBeUndefined();
    const b = reduceBrokerCom(a, { type: "broker-com-sign",
      statementId: sid, stamp });
    const c = reduceBrokerCom(b, { type: "broker-com-receive",
      statementId: sid, stamp });
    expect(c.brokerComRecv[sid]).toEqual(stamp);
    const d = reduceBrokerCom(c, { type: "broker-com-receive",
      statementId: sid, stamp: { ...stamp, by: "p2" } });
    expect(d.brokerComRecv[sid]?.by).toBe("p1");
  });

  it("a received statement keeps its sign-off until it is taken back",
    () => {
      const sid = "stm-x";
      let s = reduceBrokerCom(base(), { type: "broker-com-sign",
        statementId: sid, stamp });
      s = reduceBrokerCom(s, { type: "broker-com-receive",
        statementId: sid, stamp });
      const kept = reduceBrokerCom(s, { type: "broker-com-unsign",
        statementId: sid });
      expect(kept.brokerComSign[sid]).toBeDefined();
      const back = reduceBrokerCom(s, { type: "broker-com-unreceive",
        statementId: sid });
      expect(back.brokerComRecv[sid]).toBeUndefined();
      expect(reduceBrokerCom(back, { type: "broker-com-unsign",
        statementId: sid }).brokerComSign[sid]).toBeUndefined();
    });

  it("is audited, and its undo is its own line", () => {
    const ctx = { who: "Khalfan", make: (code: string, area: string,
      subject: unknown, text: string) => ({ code, area, subject, text }) };
    const got = brokerComAudit({ type: "broker-com-receive",
      statementId: "stm-x", stamp }, ctx as never) as unknown as
      { code: string; text: string };
    expect(got.code).toBe("pay.broker-commission-received");
    expect(got.text).toContain("received");
    const undo = brokerComAudit({ type: "broker-com-unreceive",
      statementId: "stm-x" }, ctx as never) as unknown as { code: string };
    expect(undo.code).toBe("pay.broker-commission-receipt-undone");
  });

  it("goes through the demo reducer", () => {
    const sid = cs[0]!.statement.id;
    let s = start();
    s = reduce(s, { type: "broker-com-sign", statementId: sid, stamp });
    s = reduce(s, { type: "broker-com-receive", statementId: sid, stamp });
    expect(s.brokerComRecv[sid]).toEqual(stamp);
  });
});

describe("the steps offered on a line", () => {
  const all = cs.flatMap((c) => c.exceptions);

  it("never asks the insurer to pay what it overpaid", () => {
    const over = all.filter(overpaid);
    expect(over.length).toBeGreaterThan(0);
    for (const e of over) {
      const steps = stepsFor(e);
      expect(steps).not.toContain("chase");
      expect(steps).toContain("refund");
    }
    expect(RESOLUTION_ACTION.refund)
      .toBe("Refund or carry forward the overpayment");
  });

  it("the unknown policy on Hayat's statement offers a refund", () => {
    const e = all.find((y) => y.policyNo === "UNK-2026-99999M")!;
    expect(stepsFor(e)).toContain("refund");
    expect(stepsFor(e)).not.toContain("chase");
  });

  it("a short payment still offers to ask the insurer to pay", () => {
    // CM1: a clawback that differs offers dispute, accept, hold only.
    const short = all.filter((e) => !overpaid(e) && e.kind !== "clawback");
    expect(short.length).toBeGreaterThan(0);
    for (const e of short) expect(stepsFor(e)).toContain("chase");
  });
});

describe("producer shares tie to the commission", () => {
  it("people plus the agency is what was paid on the book", () => {
    const t = splitTie(cs, payeeStatements(book, cs));
    expect(t.people + t.house).toBe(t.inBook);
    expect(t.inBook + t.held).toBe(t.received);
    expect(t.house > 0n).toBe(true);
  });
});
