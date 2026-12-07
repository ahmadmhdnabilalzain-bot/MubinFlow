import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { issuedInvoices, booksOfState, type IssuedPlacement } from
  "../../src/broker-premiums/issued";
import { BKPREM_INITIAL, reduceBkPrem, type BkPrem, type BkPremAction,
  type Stamp } from "../../src/broker-premiums/state";
import { booksOf, premiumStateOf, splitPlan, type InvoiceView } from
  "../../src/broker-premiums/world";

const book = buildBrokerBook();
const stamp: Stamp = { by: "p1", role: "gm", on: "2026-10-27" };
const run = (s: BkPrem, a: BkPremAction): BkPrem =>
  reduceBkPrem({ bkPrem: s }, a).bkPrem;
const open = booksOf(book, BKPREM_INITIAL.bkPrem).invoices.find((v) =>
  v.inv.kind === "premium" && v.owed > 0n && v.plan === null &&
  !v.credit)!;
const view = (s: BkPrem): InvoiceView =>
  booksOf(book, s).invoices.find((v) => v.inv.id === open.inv.id)!;

/** What the page does: a link for the next unpaid row, then paid. */
function payNext(s: BkPrem, n: number): BkPrem {
  const v = view(s);
  const next = v.plan?.instalments.find((i) => !i.paid);
  if (next === undefined) return s;
  const withLink = run(s, { type: "bkprem-link-new", invoiceId:
    open.inv.id, amount: next.amountFils, instalmentN: next.n,
  url: `u${n}`, stamp });
  const id = `lk-${String(withLink.links.length).padStart(3, "0")}`;
  return run(withLink, { type: "bkprem-link-pay", linkId: id,
    method: "instalment", stamp });
}

const setUp = (n: number): BkPrem => run(BKPREM_INITIAL.bkPrem,
  { type: "bkprem-plan-new", invoiceId: open.inv.id, n,
    firstDue: "2026-10-27", base: open.owed, stamp });

describe("an instalment plan is cut once", () => {
  it("splits into equal rows, the remainder on the last", () => {
    for (const n of [2, 3, 4, 5, 6]) {
      const rows = splitPlan(fils(1664775n), n, "2026-10-27");
      expect(rows.reduce((a, r) => a + r.amountFils, 0n)).toBe(1664775n);
      const each = rows[0]!.amountFils;
      for (const r of rows.slice(0, -1)) expect(r.amountFils).toBe(each);
      expect(rows[n - 1]!.amountFils - each).toBeLessThan(BigInt(n));
    }
  });

  it("paid rows keep their amount; the others do not move", () => {
    let s = setUp(4);
    const cut = view(s).plan!.instalments.map((i) => i.amountFils);
    for (let k = 1; k <= 4; k++) {
      s = payNext(s, k);
      const v = view(s);
      expect(v.plan!.instalments.map((i) => i.amountFils)).toEqual(cut);
      expect(v.plan!.instalments.filter((i) => i.paid)).toHaveLength(k);
    }
  });

  it("Paid + Owed is the total after every payment", () => {
    let s = setUp(4);
    for (let k = 1; k <= 4; k++) {
      s = payNext(s, k);
      const v = view(s);
      expect(v.paid + v.owed).toBe(v.inv.totalFils);
    }
    const done = view(s);
    expect(done.owed).toBe(0n);
    expect(done.paid).toBe(open.inv.totalFils);
  });

  it("a link pays the next unpaid row, and nothing more", () => {
    const s0 = setUp(4);
    const next = view(s0).plan!.instalments[0]!;
    const s1 = payNext(s0, 1);
    expect(view(s1).paid - view(s0).paid).toBe(next.amountFils);
    expect(view(s1).plan!.instalments[1]!.paid).toBe(false);
  });

  it("no overpayment: a link paid after the debt is cleared adds 0", () => {
    let s = setUp(2);
    s = payNext(payNext(s, 1), 2);
    const total = view(s).inv.totalFils;
    const stale = run(s, { type: "bkprem-link-new", invoiceId:
      open.inv.id, amount: total, instalmentN: null, url: "x", stamp });
    const id = `lk-${String(stale.links.length).padStart(3, "0")}`;
    const after = run(stale, { type: "bkprem-link-pay", linkId: id,
      method: "card", stamp });
    const v = view(after);
    expect(v.paid).toBe(total);
    expect(v.owed).toBe(0n);
    expect(booksOf(book, after).receipts.every((r) => r.amount > 0n))
      .toBe(true);
  });

  it("a balance link pays at most the balance still owed", () => {
    const s0 = payNext(setUp(4), 1);
    const owed = view(s0).owed;
    const s1 = run(s0, { type: "bkprem-link-new", invoiceId: open.inv.id,
      amount: fils(owed * 3n), instalmentN: null, url: "y", stamp });
    const id = `lk-${String(s1.links.length).padStart(3, "0")}`;
    const s2 = run(s1, { type: "bkprem-link-pay", linkId: id,
      method: "card", stamp });
    expect(view(s2).paid).toBe(view(s2).inv.totalFils);
  });

  it("an instalment row cannot be paid twice", () => {
    const s0 = payNext(setUp(4), 1);
    const row1 = view(s0).plan!.instalments[0]!;
    const again = run(s0, { type: "bkprem-link-new", invoiceId:
      open.inv.id, amount: row1.amountFils, instalmentN: 1, url: "z",
      stamp });
    const id = `lk-${String(again.links.length).padStart(3, "0")}`;
    const s2 = run(again, { type: "bkprem-link-pay", linkId: id,
      method: "card", stamp });
    expect(view(s2).paid).toBe(view(s0).paid);
  });

  it("states follow the plan: part-paid, then paid", () => {
    let s = setUp(2);
    const st = (): string => {
      const b = booksOf(book, s);
      return premiumStateOf(b, view(s), s);
    };
    s = payNext(s, 1);
    expect(st()).toBe("part-paid");
    s = payNext(s, 2);
    expect(st()).toBe("paid");
  });
});

describe("a policy issued in Bind and issue is a premium invoice", () => {
  const placed: IssuedPlacement = { id: "b-plc-1",
    policyNo: "PN-MOT-2026-0001", issuedOn: "2026-10-27", paidOn: null,
    totalFils: 105000, netFils: 100000, vatFils: 5000,
    offerType: "motor-comprehensive", companyId: "b-comp-none" };
  const ids = new Set<string>();

  it("raises net + 5% VAT in fils, unpaid", () => {
    const [x] = issuedInvoices([placed], ids);
    expect(x!.inv.netFils + x!.inv.vatFils).toBe(x!.inv.totalFils);
    expect(x!.inv.totalFils).toBe(105000n);
    expect(x!.line).toBe("motor");
    expect(x!.payment).toBeNull();
  });

  it("a placement not yet issued makes no invoice", () => {
    expect(issuedInvoices([{ ...placed, policyNo: null,
      issuedOn: null }], ids)).toEqual([]);
  });

  it("shows among the premium invoices, owed, then paid", () => {
    const s = { bkPrem: BKPREM_INITIAL.bkPrem };
    const find = (pl: IssuedPlacement) => booksOfState(book,
      { ...s, crm: { placements: [pl] } }).invoices.find((v) =>
      v.inv.id === "inv-iss-b-plc-1");
    const v = find(placed)!;
    expect(v.owed).toBe(105000n);
    const p = find({ ...placed, paidOn: "2026-10-28" })!;
    expect(p.owed).toBe(0n);
    expect(p.paid).toBe(105000n);
    const b = booksOfState(book, { ...s, crm: { placements:
      [{ ...placed, paidOn: "2026-10-28" }] } });
    expect(premiumStateOf(b, p, s.bkPrem)).toBe("paid");
  });

  it("paying it with a link in the premium book clears it", () => {
    let bk = BKPREM_INITIAL.bkPrem;
    bk = run(bk, { type: "bkprem-link-new", invoiceId: "inv-iss-b-plc-1",
      amount: fils(105000n), instalmentN: null, url: "u", stamp });
    bk = run(bk, { type: "bkprem-link-pay", linkId: "lk-001",
      method: "card", stamp });
    const b = booksOfState(book, { bkPrem: bk, crm: {
      placements: [placed] } });
    const v = b.invoices.find((x) => x.inv.id === "inv-iss-b-plc-1")!;
    expect(v.owed).toBe(0n);
    expect(premiumStateOf(b, v, bk)).toBe("paid");
  });
});
