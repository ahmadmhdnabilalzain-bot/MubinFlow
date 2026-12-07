import { describe, expect, it } from "vitest";
import { fils, mulDiv } from "@payroll/engine";
import { buildBrokerBook, diffDays, vatOf } from
  "../../src/broker-premiums/source";
import { booksOf, NO_PREM } from "../../src/broker-premiums/world";
import {
  cancellable, cancelFigures, cancellationOf, withCancelled,
} from "../../src/broker-premiums/cancel";
import { refundWhy } from "../../src/broker-premiums/CancelPanel";
import { brokerPostings } from "../../src/broker-premiums/postings";
import { BKPREM_INITIAL, reduceBkPrem, type BkPremSlice }
  from "../../src/broker-premiums/state";
import { bkPremAudit } from "../../src/broker-premiums/audit";
import { accountsOf, remitLines } from "../../src/broker-insurers/model";
import { isSum } from "../../src/components/explain/types";
import { factsOf } from "../../src/home/broker/facts";
import { INITIAL, type DemoState } from "../../src/demo/state";

const book = buildBrokerBook();
const live = book.policies.filter((p) => p.status === "live")
  .sort((a, b) => a.id.localeCompare(b.id));
const p = live.find((x) => x.kind.startsWith("motor") &&
  diffDays(x.start, x.end) + 1 === 365 && x.start < book.today &&
  x.end > book.today)!;
const stamp = { by: "p1", role: "gm" as never, on: book.today };

const cancelAction = (on: string) => {
  const f = cancelFigures(p, on);
  return { type: "bkprem-cancel" as const, policyId: p.id,
    clientId: p.clientId, reason: "sold-car" as const, on,
    refundNet: f.refundNet, refundVat: f.refundVat, clawback: f.clawback,
    clawbackVat: f.clawbackVat, stamp };
};
const start = (): BkPremSlice => BKPREM_INITIAL;

describe("cancellation refund maths", () => {
  it("is net premium x days left / days in the year, VAT 5%, fils", () => {
    expect(p).toBeDefined();
    const on = book.today;
    const left = diffDays(on, p.end);
    const f = cancelFigures(p, on);
    expect(f.term).toBe(365);
    expect(f.left).toBe(left);
    expect(f.refundNet).toBe(mulDiv(p.premiumFils, BigInt(left), 365n,
      "HALF_UP"));
    expect(f.refundVat).toBe(vatOf(f.refundNet));
    expect(f.refundTotal).toBe(f.refundNet + f.refundVat);
  });

  it("a hand worked case", () => {
    const q = { ...p, start: "2026-01-01", end: "2026-12-31",
      premiumFils: fils(365_000n), insurerId: "ins-najma" };
    const f = cancelFigures(q, "2026-10-01");
    // 91 days left of 365: 365000 x 91 / 365 = 91000; VAT 4550.
    expect(f.left).toBe(91);
    expect(f.refundNet).toBe(91_000n);
    expect(f.refundVat).toBe(4_550n);
    expect(f.refundTotal).toBe(95_550n);
    // Motor, Najma: 12%: 10920 and 5% VAT on it, 546.
    expect(f.rateBps).toBe(1200n);
    expect(f.clawback).toBe(10_920n);
    expect(f.clawbackVat).toBe(546n);
  });

  it("the whole term is refunded on the first day, nothing on the last",
    () => {
      expect(cancelFigures(p, p.start).left).toBe(364);
      expect(cancelFigures(p, p.end).refundNet).toBe(0n);
      expect(cancelFigures(p, "2000-01-01").left).toBe(365);
    });

  it("'Why this figure' adds up", () => {
    const w = refundWhy(p, cancelFigures(p, book.today));
    expect(isSum(w)).toBe(true);
  });
});

describe("cancelling through the premium book", () => {
  it("raises a credit note that balances in the ledger", () => {
    const s = reduceBkPrem(start(), cancelAction(book.today));
    const f = cancelFigures(p, book.today);
    const b = booksOf(book, s.bkPrem);
    const cn = b.invoices.find((v) => v.inv.endorsementId ===
      `cancel-${p.id}`)!;
    expect(cn.credit).toBe(true);
    expect(cn.inv.invoiceNo.startsWith("CN-2026-")).toBe(true);
    expect(cn.inv.totalFils).toBe(-f.refundTotal);
    const post = brokerPostings(b).find((x) =>
      x.id === `broker:prem:endorse-credit:${cn.inv.id}`)!;
    expect(post.lines.reduce((n, l) => n + l.debit, 0n))
      .toBe(post.lines.reduce((n, l) => n + l.credit, 0n));
  });

  it("the policy reads Cancelled, once, and cannot be cancelled twice",
    () => {
      const s = reduceBkPrem(start(), cancelAction(book.today));
      expect(cancellable(p, s.bkPrem)).toBe(false);
      const again = reduceBkPrem(s, cancelAction(book.today));
      expect(again.bkPrem.cancelled).toHaveLength(1);
      expect(again.bkPrem.endorsed).toHaveLength(1);
      const live2 = withCancelled(book, s.bkPrem).policies
        .find((x) => x.id === p.id)!;
      expect(live2.status).toBe("cancelled");
      expect(live2.cancelledOn).toBe(book.today);
      expect(live2.cancelReason).toBe("Sold the car");
      expect(withCancelled(book, NO_PREM)).toBe(book);
    });

  it("undo works until it is sent, then no more", () => {
    let s = reduceBkPrem(start(), cancelAction(book.today));
    s = reduceBkPrem(s, { type: "bkprem-cancel-undo", policyId: p.id });
    expect(s.bkPrem.cancelled).toHaveLength(0);
    expect(s.bkPrem.endorsed).toHaveLength(0);
    expect(cancellable(p, s.bkPrem)).toBe(true);
    s = reduceBkPrem(s, cancelAction(book.today));
    s = reduceBkPrem(s, { type: "bkprem-cancel-send", policyId: p.id,
      stamp });
    expect(cancellationOf(s.bkPrem, p.id)?.sentOn).toBe(book.today);
    const kept = reduceBkPrem(s, { type: "bkprem-cancel-undo",
      policyId: p.id });
    expect(kept.bkPrem.cancelled).toHaveLength(1);
    expect(kept.bkPrem.endorsed).toHaveLength(1);
  });

  it("the insurer's account takes the commission back", () => {
    const f = cancelFigures(p, book.today);
    const s = reduceBkPrem(start(), cancelAction(book.today));
    const before = accountsOf(remitLines(booksOf(book, NO_PREM)), [])
      .find((a) => a.insurer.id === p.insurerId)!;
    const lines = remitLines(booksOf(book, s.bkPrem));
    const after = accountsOf(lines, [])
      .find((a) => a.insurer.id === p.insurerId)!;
    const l = lines.find((x) => x.policyNo === p.policyNo &&
      x.kind === "credit")!;
    expect(l.collected).toBe(-f.refundNet);
    expect(l.commission).toBe(-f.clawback);
    expect(l.vat).toBe(-f.clawbackVat);
    expect(after.collected).toBe(before.collected - f.refundNet);
    // Corrected requirement (BK1F): the commission is reference only, so
    // it is not deducted: what is to remit is collected less remitted.
    expect(after.commission + after.vat).toBe(before.commission +
      before.vat - f.clawback - f.clawbackVat);
    expect(after.toRemit).toBe(after.collected - after.remitted);
  });

  it("a cancellation with nothing unused raises no credit note", () => {
    const s = reduceBkPrem(start(), cancelAction(p.end));
    expect(s.bkPrem.cancelled).toHaveLength(1);
    expect(s.bkPrem.endorsed).toHaveLength(0);
  });

  it("has an audit line for each step, with no amount", () => {
    const c = { who: "Ana", make: (code: string, area: string,
      subject: unknown, text: string) => ({ code, area, subject, text }) };
    for (const a of [cancelAction(book.today),
      { type: "bkprem-cancel-send" as const, policyId: p.id, stamp },
      { type: "bkprem-cancel-undo" as const, policyId: p.id }]) {
      const line = bkPremAudit(a, c as never) as unknown as
        { text: string };
      expect(line.text).toMatch(/^Ana /);
      expect(line.text).not.toMatch(/\d{3}/);
    }
  });
});

describe("Home moves when a policy is cancelled", () => {
  it("one policy fewer in force; the overdue figure is not touched", () => {
    const before = factsOf({ ...INITIAL } as DemoState);
    const s = reduceBkPrem(start(), cancelAction(book.today));
    const after = factsOf({ ...INITIAL, bkPrem: s.bkPrem } as DemoState);
    expect(after.glance.policies).toBe(before.glance.policies - 1);
    expect(after.owed).toEqual(before.owed);
  });
});
