import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { afterEach, describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { buildLedger } from "../../src/ledger/derive";
import { sourcesOf } from "../../src/ledger/sources";
import { enabled } from "../../src/tenant/modules";
import { setTenantConfig } from "../../src/tenant/tenant";
import { brokerHook, brokerPostings } from
  "../../src/broker-premiums/postings";
import { demoProvider, PROVIDER_METHODS, PROVIDER_NAME } from
  "../../src/broker-premiums/provider";
import { BKPREM_INITIAL, reduceBkPrem, type BkPremAction, type Stamp }
  from "../../src/broker-premiums/state";
import { booksOf, cashByLine, certificateAvailable, creditOf, paidEnough,
  pastDueOfClient, pastDueOfPolicy, premiumStateOf, splitPlan, waitingFor }
  from "../../src/broker-premiums/world";

const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
afterEach(() => setTenantConfig(null));

const book = buildBrokerBook();
const stamp: Stamp = { by: "p1", role: "gm", on: "2026-10-27" };
const act = (s: typeof BKPREM_INITIAL, a: BkPremAction) =>
  reduceBkPrem(s, a);
const start = (): DemoState => ({ ...INITIAL });

const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const ledgerIds = (s: DemoState): string[] =>
  buildLedger(sourcesOf(src.at(s.ibans), s, x, pay)).journals
    .map((j) => j.id);

describe("a bank tenant gets no broker journal", () => {
  it("the posting hook returns nothing for the bank", () => {
    setTenantConfig(config("zarqan"));
    expect(brokerHook(start())).toEqual([]);
  });

  it("the whole bank ledger holds no broker journal", () => {
    setTenantConfig(config("zarqan"));
    const ids = ledgerIds(start());
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.filter((i) => i.startsWith("broker:"))).toEqual([]);
  });

  it("the insurer and the small company get none either", () => {
    for (const id of ["najma", "mirsal", "elnilein"]) {
      setTenantConfig(config(id));
      expect(brokerHook(start())).toEqual([]);
    }
  });

  it("the module is off for bank, insurer and sme, on for broker", () => {
    for (const id of ["zarqan", "najma", "mirsal", "elnilein"]) {
      setTenantConfig(config(id));
      expect(enabled("broker-premiums")).toBe(false);
    }
    setTenantConfig(config("sahra"));
    expect(enabled("broker-premiums")).toBe(true);
  });

  it("a broker tenant does get them, balanced, in its ledger", () => {
    setTenantConfig(config("sahra"));
    const posts = brokerHook(start());
    expect(posts.length).toBeGreaterThan(100);
    for (const p of posts) {
      const d = p.lines.reduce((n, l) => n + l.debit, 0n);
      const c = p.lines.reduce((n, l) => n + l.credit, 0n);
      expect(d, p.id).toBe(c);
      expect(p.id.startsWith("broker:prem:")).toBe(true);
    }
    expect(new Set(posts.map((p) => p.id)).size).toBe(posts.length);
    const ids = ledgerIds(start());
    expect(ids.filter((i) => i.startsWith("broker:prem:")).length)
      .toBeGreaterThan(100);
  });
});

describe("policy events post journals", () => {
  const posts = brokerPostings(booksOf(book, BKPREM_INITIAL.bkPrem));
  const kinds = new Set(posts.map((p) => p.id.split(":")[2]));

  it("issue, endorse, cancel and payment each have a journal", () => {
    expect(kinds.has("issue")).toBe(true);
    expect(kinds.has("pay")).toBe(true);
    expect(kinds.has("cancel")).toBe(true);
    expect(kinds.has("endorse-credit")).toBe(true);
  });

  it("a renewal's premium is described as a renewal", () => {
    expect(posts.some((p) => p.detail.startsWith("Renewal premium")))
      .toBe(true);
  });

  it("a cancellation credit note swaps the issue sides", () => {
    const c = posts.find((p) => p.id.startsWith("broker:prem:cancel:"))!;
    const rec = c.lines.find((l) => l.account === "1310")!;
    expect(rec.credit).toBeGreaterThan(0n);
    expect(rec.debit).toBe(0n);
  });

  it("uses only accounts of the existing chart", () => {
    const codes = new Set(posts.flatMap((p) => p.lines.map((l) =>
      l.account)));
    expect([...codes].sort()).toEqual(["1010", "1310", "2010", "2310",
      "4010"]);
  });
});

describe("the premium books", () => {
  const b = booksOf(book, BKPREM_INITIAL.bkPrem);

  it("owed is total less paid and never below zero", () => {
    for (const v of b.invoices) {
      expect(v.owed).toBeGreaterThanOrEqual(0n);
      if (!v.credit && v.inv.status !== "credited" &&
        v.inv.status !== "refunded") {
        expect(v.owed).toBe(v.inv.totalFils > v.paid
          ? v.inv.totalFils - v.paid : 0n);
      }
    }
  });

  it("past due is the missed instalments or the late balance", () => {
    expect(b.pastDue.length).toBeGreaterThan(0);
    for (const p of b.pastDue) {
      const v = b.invoices.find((y) => y.inv.id === p.invoiceId)!;
      expect(p.owed).toBe(v.pastDue);
      expect(p.owed).toBeLessThanOrEqual(v.owed);
      expect(p.daysLate).toBeGreaterThan(0);
    }
    const sorted = [...b.pastDue].map((p) => p.daysLate);
    expect(sorted).toEqual([...sorted].sort((a, c) => c - a));
  });

  it("the client and policy selectors add up to the list", () => {
    const total = b.pastDue.reduce((n, p) => n + p.owed, 0n);
    const ids = [...new Set(b.pastDue.map((p) => p.clientId))];
    const sum = ids.reduce((n, id) => n + pastDueOfClient(b, id).total,
      0n);
    expect(sum).toBe(total);
    const p0 = b.pastDue.find((p) => p.policyId !== null)!;
    expect(pastDueOfPolicy(b, p0.policyId!)).toBeGreaterThan(0n);
    expect(pastDueOfClient(b, "nobody").total).toBe(0n);
  });

  it("cash flow by line: motor, medical and home add to the invoices",
    () => {
      const rows = cashByLine(b);
      expect(rows.map((r) => r.line)).toEqual(["motor", "medical",
        "home"]);
      const billed = rows.reduce((n, r) => n + r.billed, 0n);
      const real = b.invoices.filter((v) => !v.credit)
        .reduce((n, v) => n + v.inv.totalFils, 0n);
      expect(billed).toBe(real);
      for (const r of rows) {
        expect(r.net).toBe(r.collected - r.credited);
        // The home line has no invoice in the data set itself.
        expect(r.collected).toBeGreaterThanOrEqual(r.line === "home" ? 0n
          : 1n);
      }
    });

  it("a credit note is the unused days, with 5% VAT, in fils", () => {
    const cancelled = book.policies.filter((p) => creditOf(p) !== null);
    expect(cancelled.length).toBeGreaterThan(0);
    for (const p of cancelled) {
      const c = creditOf(p)!;
      expect(c.total).toBe(c.net + c.vat);
      expect(c.net).toBeLessThanOrEqual(p.premiumFils);
    }
  });

  it("instalments split exactly, the last carries the remainder", () => {
    const parts = splitPlan(fils(100_001n), 6, "2026-11-01");
    expect(parts).toHaveLength(6);
    expect(parts.reduce((n, p) => n + p.amountFils, 0n)).toBe(100_001n);
    expect(parts[1]!.dueOn).toBe("2026-12-01");
  });
});

describe("links, receipts and plans", () => {
  const open = booksOf(book, BKPREM_INITIAL.bkPrem).invoices
    .find((v) => v.owed > 0n && v.plan === null)!;

  it("the Demo provider says it is a demo and makes a fake address", () => {
    const o = demoProvider.create({ n: 3, invoiceNo: "INV-2026-00042",
      amount: fils(500n) });
    expect(PROVIDER_NAME).toBe("Demo: payment links");
    expect(PROVIDER_METHODS).toBe("card, wallet or instalments");
    expect(o.url.startsWith("https://pay.demo.example/")).toBe(true);
    expect(o.methods).toEqual(["card", "wallet", "instalment"]);
  });

  it("a paid link raises a receipt and lowers what is owed", () => {
    let s = BKPREM_INITIAL.bkPrem;
    s = act({ bkPrem: s }, { type: "bkprem-link-new", invoiceId:
      open.inv.id, amount: open.owed, instalmentN: null, url: "u",
      stamp }).bkPrem;
    s = act({ bkPrem: s }, { type: "bkprem-link-pay", linkId: "lk-001",
      method: "wallet", stamp }).bkPrem;
    const b = booksOf(book, s);
    expect(b.receipts.map((r) => r.no)).toEqual(["RC-L-0001"]);
    const v = b.invoices.find((y) => y.inv.id === open.inv.id)!;
    expect(v.owed).toBe(0n);
    expect(b.pastDue.some((p) => p.invoiceId === open.inv.id)).toBe(false);
    const posts = brokerPostings(b);
    expect(posts.some((p) => p.id === "broker:prem:pay:RC-L-0001"))
      .toBe(true);
  });

  it("the same link cannot be made twice or paid twice", () => {
    const mk: BkPremAction = { type: "bkprem-link-new", invoiceId: "i",
      amount: fils(100n), instalmentN: null, url: "u", stamp };
    let s = act(BKPREM_INITIAL, mk);
    s = act(s, mk);
    expect(s.bkPrem.links).toHaveLength(1);
    const pay: BkPremAction = { type: "bkprem-link-pay", linkId: "lk-001",
      method: "card", stamp };
    s = act(act(s, pay), pay);
    expect(s.bkPrem.links[0]!.paidOn).toBe("2026-10-27");
    expect(act(BKPREM_INITIAL, { ...mk, amount: fils(0n) }).bkPrem.links)
      .toHaveLength(0);
  });

  it("a plan made here splits the balance and pays by instalment", () => {
    let s = act(BKPREM_INITIAL, { type: "bkprem-plan-new", invoiceId:
      open.inv.id, n: 4, firstDue: "2026-10-27", stamp }).bkPrem;
    const v = booksOf(book, s).invoices.find((y) =>
      y.inv.id === open.inv.id)!;
    expect(v.plan?.own).toBe(true);
    expect(v.plan?.instalments).toHaveLength(4);
    expect(v.plan!.instalments.reduce((n, i) => n + i.amountFils, 0n))
      .toBe(open.owed);
    s = act({ bkPrem: s }, { type: "bkprem-link-new", invoiceId:
      open.inv.id, amount: v.plan!.instalments[0]!.amountFils,
      instalmentN: 1, url: "u", stamp }).bkPrem;
    s = act({ bkPrem: s }, { type: "bkprem-link-pay", linkId: "lk-001",
      method: "instalment", stamp }).bkPrem;
    const v2 = booksOf(book, s).invoices.find((y) =>
      y.inv.id === open.inv.id)!;
    expect(v2.plan!.instalments[0]!.paid).toBe(true);
    expect(v2.owed).toBe(open.owed - v.plan!.instalments[0]!.amountFils);
    expect(act({ bkPrem: s }, { type: "bkprem-plan-new", invoiceId:
      open.inv.id, n: 2, firstDue: "2026-10-27", stamp }).bkPrem.plans)
      .toHaveLength(1);
  });

  it("the story reducer carries the slice", () => {
    const s = reduce(start(), { type: "bkprem-link-new", invoiceId: "i",
      amount: fils(100n), instalmentN: null, url: "u", stamp });
    expect(s.bkPrem.links).toHaveLength(1);
  });
});

describe("the shared states and handoffs", () => {
  const own = BKPREM_INITIAL.bkPrem;
  const b = booksOf(book, own);
  const states = new Set(b.invoices.map((v) => premiumStateOf(b, v, own)));

  it("uses the shared names and never says refunded", () => {
    const allowed = ["invoiced", "link-sent", "paid", "part-paid",
      "overdue", "credited"];
    for (const st of states) expect(allowed).toContain(st);
    expect(states.has("paid")).toBe(true);
    expect(states.has("overdue")).toBe(true);
  });

  it("overdue states match the past-due list exactly", () => {
    const late = b.invoices.filter((v) =>
      premiumStateOf(b, v, own) === "overdue").map((v) => v.inv.id);
    expect(late.sort()).toEqual(b.pastDue.map((p) => p.invoiceId).sort());
  });

  it("a made link moves an invoice to link-sent, a paid one to paid", () => {
    const v = b.invoices.find((y) => y.owed > 0n && y.pastDue === 0n &&
      y.paid === 0n && premiumStateOf(b, y, own) === "invoiced");
    if (v === undefined) return;
    const s1 = act({ bkPrem: own }, { type: "bkprem-link-new",
      invoiceId: v.inv.id, amount: v.owed, instalmentN: null, url: "u",
      stamp }).bkPrem;
    const b1 = booksOf(book, s1);
    expect(premiumStateOf(b1, b1.invoices.find((y) =>
      y.inv.id === v.inv.id)!, s1)).toBe("link-sent");
    const s2 = act({ bkPrem: s1 }, { type: "bkprem-link-pay",
      linkId: "lk-001", method: "card", stamp }).bkPrem;
    const b2 = booksOf(book, s2);
    expect(premiumStateOf(b2, b2.invoices.find((y) =>
      y.inv.id === v.inv.id)!, s2)).toBe("paid");
  });

  it("paid makes the certificate available, unpaid does not", () => {
    const paidV = b.invoices.find((v) => v.inv.kind === "premium" &&
      v.owed === 0n && v.inv.policyId !== undefined &&
      paidEnough(v))!;
    expect(certificateAvailable(b, paidV.inv.policyId!)).toBe(true);
    const open = b.invoices.find((v) => v.inv.kind === "premium" &&
      v.owed > 0n && !paidEnough(v))!;
    expect(certificateAvailable(b, open.inv.policyId!)).toBe(false);
    expect(certificateAvailable(b, "no-policy")).toBe(false);
  });

  it("the first paid instalment is enough when there is a plan", () => {
    const v = b.invoices.find((y) => y.plan !== null && y.owed > 0n &&
      y.plan.instalments[0]?.paid === true);
    if (v !== undefined) expect(paidEnough(v)).toBe(true);
  });

  it("waiting-for lists the overdue invoices with the next step", () => {
    for (const seat of ["hr", "employee", "manager", "gm"] as const) {
      const w = waitingFor(b, seat);
      expect(w).toHaveLength(b.pastDue.length);
      expect(w[0]?.next.length).toBeGreaterThan(0);
    }
    expect(waitingFor(b, "hr")[0]?.next).toBe("Chase the payment");
  });
});
