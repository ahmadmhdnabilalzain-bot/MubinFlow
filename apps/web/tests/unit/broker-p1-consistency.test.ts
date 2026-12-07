import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { fils } from "@payroll/engine";
import { clientRows, pastDueOf } from "../../src/broker-clients/model";
import { countsOf, rowsOf } from "../../src/broker-claimdesk/rows";
import { deskNow } from "../../src/broker-claimdesk/clock";
import { BROKER_NOW } from "../../src/broker-claimdesk/source";
import { changesThisMonth } from "../../src/broker-group-medical/history";
import { groupCompanies } from "../../src/broker-group-medical/source";
import { INITIAL } from "../../src/demo/state";
import { buildInsights } from "../../src/broker-insights/model";
import { BKPREM_INITIAL } from "../../src/broker-premiums/state";
import { booksOf, pastDueRows } from "../../src/broker-premiums/world";
import { deskToCall, overdueOwed } from "../../src/home/broker/model";

const book = buildBrokerBook();
const sum = (xs: readonly bigint[]): bigint =>
  xs.reduce((n, x) => n + x, 0n);

describe("one overdue-premium figure", () => {
  const rows = pastDueRows(book);
  const total = sum(rows.map((x) => x.owed));

  it("is the six overdue invoices, AED 45,606.75", () => {
    expect(rows.length).toBe(6);
    expect(total).toBe(4_560_675n);
  });

  it("Home reads it", () => {
    const o = overdueOwed(booksOf(book, BKPREM_INITIAL.bkPrem));
    expect(o.invoices).toBe(6);
    expect(o.fils).toBe(fils(total));
  });

  it("Insights reads it", () => {
    const c = buildInsights(book).cash;
    expect(c.pastDueCount).toBe(6);
    expect(c.totals.pastDueFils).toBe(fils(total));
  });

  it("Client 360 reads it, client by client and in the list", () => {
    const all = new Set(book.clients.map((x) => x.id));
    const per = [...all].map((id) => pastDueOf(book, new Set([id])));
    const lines = per.reduce((n, p) => n + (p?.lines.length ?? 0), 0);
    expect(lines).toBe(6);
    expect(sum(per.map((p) => p?.total ?? 0n))).toBe(total);
    const list = clientRows(book).filter((r) => r.pastDue !== null);
    expect(list.length).toBeGreaterThan(0);
  });

  it("a part paid invoice on a plan with no missed instalment is not", () => {
    const planned = booksOf(book, BKPREM_INITIAL.bkPrem).invoices
      .filter((v) => v.plan !== null && v.paid > 0n && v.pastDue === 0n);
    expect(planned.length).toBeGreaterThan(0);
    for (const v of planned) {
      expect(rows.some((x) => x.invoiceId === v.inv.id)).toBe(false);
    }
  });
});

describe("Home follow-up target equals the claims desk To call", () => {
  it("counts the same red claims", () => {
    const now = deskNow(BROKER_NOW, 0);
    const desk = rowsOf(book, INITIAL, now);
    const t = deskToCall(desk);
    expect(t.motor + t.medical).toBe(countsOf(desk).red);
  });
});

describe("group medical: Changes this month", () => {
  it("counts the endorsements of the demo clock's month", () => {
    const counts = groupCompanies(book).map((g) =>
      changesThisMonth(INITIAL, g.client.id, book.today, book));
    expect(counts.every((n) => n > 0)).toBe(true);
    const harbour = groupCompanies(book)
      .find((g) => g.client.name.startsWith("Harbour"))!;
    expect(changesThisMonth(INITIAL, harbour.client.id, book.today, book))
      .toBe(4);
    expect(changesThisMonth(INITIAL, harbour.client.id, "2025-01-15", book))
      .toBe(0);
  });
});
