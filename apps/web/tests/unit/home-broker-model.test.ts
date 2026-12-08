import { describe, expect, it } from "vitest";
import { motorClaimsPastTarget } from "@payroll/demo-data/broker/motor-claims";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { brokerBook } from "../../src/broker-clients/source";
import { checkAll } from "../../src/broker-commission/model";
import { BKPREM_INITIAL } from "../../src/broker-premiums/state";
import { booksOf } from "../../src/broker-premiums/world";
import { BQ_INITIAL } from "../../src/broker-quotes/state";
import {
  bookGlance, clientsOf, commissionWait, crossSellCount, MY_SLOT,
  messagesWaiting, motorPastTarget, openClaims, overdueOwed,
  pipelineByStage, premiumsDue, quoteWait, renewalWindows, renewalsAtRisk,
  hoursBetween, linksOut, medicalOverdue,
} from "../../src/home/broker/model";

const book = brokerBook();

/** The broker Homes' figures against the data set's own pins
 * (docs/broker/DATA.md) and its own selectors. */
describe("broker Home figures", () => {
  it("the book at a glance matches the data set", () => {
    const g = bookGlance(book);
    // 82 in the data set, plus the five seeded home policies (PL1).
    expect(g.policies).toBe(87);
    expect(g.premium).toBe(218_058_206n); // 216,636,900 + home seeds
  });

  it("renewals due in 15, 30 and 45 days are 8, 17 and 26", () => {
    // 7, 15 and 23 in the data set, plus three seeded home policies
    // ending in 12, 26 and 42 days (PL1).
    expect(renewalWindows(book)).toEqual({ d15: 8, d30: 17, d45: 26 });
  });

  it("a producer's renewals are a part of the whole", () => {
    const mine = renewalWindows(book, MY_SLOT);
    expect(mine.d45).toBeGreaterThan(0);
    expect(mine.d45).toBeLessThan(23);
  });

  it("renewals at risk are the ones with no quote yet", () => {
    const risk = renewalsAtRisk(book);
    expect(risk.length).toBeGreaterThan(0);
    expect(risk.every((r) => r.daysLeft <= 30)).toBe(true);
    expect(risk.some((r) => r.state === "renewal-quoted")).toBe(false);
  });

  it("overdue premium is six clients and AED 45,659.25", () => {
    const books = booksOf(book, BKPREM_INITIAL.bkPrem);
    const o = overdueOwed(books);
    expect(o.clients).toBe(6);
    expect(o.fils).toBe(4_565_925n);
    expect(premiumsDue(books).fils).toBeGreaterThanOrEqual(o.fils);
    const mine = overdueOwed(books, clientsOf(book, MY_SLOT));
    expect(mine.fils).toBeLessThanOrEqual(o.fils);
  });

  it("claims past the insurer's target equal the data set's own", () => {
    const b = buildBrokerBook();
    const theirs = motorClaimsPastTarget(b.claims, b.claimSettings)
      .map((x) => x.claimId).sort();
    expect(theirs).toEqual(["clm-009", "clm-010"]);
    expect(motorPastTarget(book).sort()).toEqual(theirs);
    expect(Array.isArray(medicalOverdue(book))).toBe(true);
  });

  it("hours between two times counts across midnight", () => {
    expect(hoursBetween("2026-10-26T22:00", "2026-10-27T10:00")).toBe(12);
    expect(hoursBetween("2026-10-24T10:00", "2026-10-27T10:00")).toBe(72);
  });

  it("commission: three statements carry the four mismatches", () => {
    const cs = checkAll(book, {});
    const w = commissionWait(cs, {});
    expect(w.mismatches).toBe(cs.reduce((n, c) => n + c.open, 0));
    expect(w.withMismatch).toBe(3);
    expect(w.unsigned).toBe(6);
    expect(w.readyToSign).toBe(3);
    // Signing off a clean statement takes it off the list.
    const signed = { [cs[0]!.statement.id]: {} };
    expect(commissionWait(cs, signed).unsigned).toBe(5);
  });

  it("the pipeline holds all 42 opportunities in six stages", () => {
    const rows = pipelineByStage(book);
    expect(rows).toHaveLength(6);
    expect(rows.reduce((n, r) => n + r.count, 0)).toBe(42);
    const mine = pipelineByStage(book, MY_SLOT);
    expect(mine.reduce((n, r) => n + r.count, 0)).toBe(22);
  });

  it("quotations waiting come from the store", () => {
    const w = quoteWait(BQ_INITIAL, book.today);
    expect(w.forClient + w.pastDay + w.toPlace).toBeGreaterThan(0);
    // Each quotation belongs to the producer of its opportunity.
    const by = (slot: string) =>
      quoteWait(BQ_INITIAL, book.today, slot, book);
    const slots = ["PR-01", "PR-02", "PR-03"];
    for (const k of ["forClient", "pastDay", "toPlace"] as const) {
      expect(slots.reduce((n, x) => n + by(x)[k], 0)).toBe(w[k]);
    }
    expect(by(MY_SLOT).toPlace).toBeLessThan(w.toPlace);
  });

  it("open claims, links and messages are counted", () => {
    expect(openClaims(book).length).toBeGreaterThan(0);
    expect(openClaims(book, clientsOf(book, MY_SLOT)).length)
      .toBeLessThanOrEqual(openClaims(book).length);
    expect(linksOut(book)).toBeGreaterThanOrEqual(0);
    expect(messagesWaiting(book)).toBeGreaterThanOrEqual(0);
    expect(crossSellCount(book)).toBeGreaterThan(0);
  });
});
