import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { diffDays } from "@payroll/demo-data/broker/dates";
import { INITIAL } from "../../src/demo/state";
import { renewalWindows, renewalsAtRisk, MY_SLOT }
  from "../../src/home/broker/model";
import { countRows, openRenewals, renewalCounts }
  from "../../src/broker-renewals/count";
import { groupTotals } from "../../src/broker-renewals/schedule";
import {
  BROKER_RENEWAL_INITIAL, reduceBrokerRenewal, type BrokerRenewalStore,
  type RenewalOutcome,
} from "../../src/broker-renewals/state";
import { renewalsWaitingFor } from "../../src/broker-renewals/schedule";

/**
 * One renewal story. Home's headline, the Renewals page bands, the CRM
 * overview's "Renewals due", the CRM renewals list and Client 360 all
 * read the one renewal store through `count.ts`. This holds them to the
 * same numbers, before and after a renewed or lost action, and checks
 * the numbers against a count worked out here from the policies alone.
 */
const book = buildBrokerBook();
const empty = BROKER_RENEWAL_INITIAL.brokerRenewal;

/** The readers, as each page calls them. */
function readers(store: BrokerRenewalStore) {
  const home = renewalWindows(book, undefined, store);
  const rows = openRenewals(book, store);
  const page = groupTotals(rows);
  const crm = countRows(rows, store.outcomes);   // list and overview
  const overview = renewalCounts(book, store).open;
  return { home, page, crm, overview };
}

/** The same numbers, from the policies, with no shared code. */
function byHand(closed: ReadonlySet<string>) {
  const live = book.policies.filter((p) => !closed.has(p.id));
  const left = (p: { end: string }): number => diffDays(book.today, p.end);
  const inForce = live.filter((p) => p.status === "live"
    || p.status === "renewal-due");
  const within = (n: number): number => inForce.filter((p) =>
    left(p) >= 0 && left(p) <= n).length;
  return { d15: within(15), d30: within(30), d45: within(45),
    lapsed: live.filter((p) => p.status === "lapsed").length };
}

const close = (s: BrokerRenewalStore, o: RenewalOutcome): BrokerRenewalStore =>
  reduceBrokerRenewal({ ...INITIAL, brokerRenewal: s },
    { type: "broker-renewal-close", outcome: o }).brokerRenewal;

const outcome = (policyId: string, outcome: "renewed" | "lost")
  : RenewalOutcome => {
  const p = book.policies.find((x) => x.id === policyId)!;
  return { policyId, clientId: p.clientId, outcome,
    reason: outcome === "lost" ? "price" : null, note: "", by: "gm",
    on: book.today };
};

const idsIn = (min: number, max: number): string[] => book.policies
  .filter((p) => (p.status === "live" || p.status === "renewal-due")
    && diffDays(book.today, p.end) >= min
    && diffDays(book.today, p.end) <= max).map((p) => p.id);

describe("before any action", () => {
  const r = readers(empty);
  it("Home says 7, 15 and 23, as worked out from the policies", () => {
    expect(r.home).toEqual({ d15: 7, d30: 15, d45: 23 });
    expect(byHand(new Set())).toMatchObject({ d15: 7, d30: 15, d45: 23 });
  });

  it("the Renewals page bands are 8, 8, 7 and 11 with 8 lapsed", () => {
    const n = (g: string): number =>
      r.page.find((t) => t.group === g)!.count;
    expect([n("d45"), n("d30"), n("d15"), n("later")]).toEqual([8, 8, 7, 11]);
    expect(n("lapsed")).toBe(8);
  });

  it("the CRM list and overview read the same figures", () => {
    expect(r.crm.within15).toBe(r.home.d15);
    expect(r.crm.within30).toBe(r.home.d30);
    expect(r.crm.within45).toBe(r.home.d45);
    expect(r.crm.lapsed).toBe(8);
    expect(r.overview).toBe(23 + 8);
    expect(r.crm.renewed + r.crm.lost).toBe(0);
  });
});

describe("after Mark renewed or Mark lost, every reader moves together", () => {
  const within15 = idsIn(0, 15)[0]!;
  const lapsed = book.policies.find((p) => p.status === "lapsed")!.id;

  it("renewing a policy ending within 15 days takes one off every count",
    () => {
      const s = close(empty, outcome(within15, "renewed"));
      const r = readers(s);
      expect(r.home).toEqual({ d15: 6, d30: 14, d45: 22 });
      expect(byHand(new Set([within15]))).toMatchObject(
        { d15: 6, d30: 14, d45: 22 });
      expect(r.crm.within45).toBe(22);
      expect(r.overview).toBe(22 + 8);
      expect(r.page.find((t) => t.group === "d15")!.count).toBe(6);
      expect([r.crm.renewed, r.crm.lost]).toEqual([1, 0]);
    });

  it("losing a lapsed policy takes one off the lapsed list", () => {
    const s = close(empty, outcome(lapsed, "lost"));
    const r = readers(s);
    expect(r.crm.lapsed).toBe(7);
    expect(r.page.find((t) => t.group === "lapsed")!.count).toBe(7);
    expect(r.overview).toBe(23 + 7);
    expect(r.home).toEqual({ d15: 7, d30: 15, d45: 23 });
    expect(byHand(new Set([lapsed])).lapsed).toBe(7);
    expect([r.crm.renewed, r.crm.lost]).toEqual([0, 1]);
  });

  it("one action from either page is one action: the same store", () => {
    const a = close(close(empty, outcome(within15, "renewed")),
      outcome(lapsed, "lost"));
    const r = readers(a);
    expect(r.overview).toBe(22 + 7);
    expect(r.home.d45).toBe(r.crm.within45);
    expect(r.page.reduce((n, t) => n + t.count, 0))
      .toBe(openRenewals(book, a).length);
  });

  it("a producer's figures stay a part of the whole", () => {
    const mine = renewalCounts(book, empty, MY_SLOT);
    expect(mine.within45).toBeGreaterThan(0);
    expect(mine.within45).toBeLessThan(23);
    expect(renewalWindows(book, MY_SLOT, empty).d45).toBe(mine.within45);
  });

  it("at risk and the producer's waiting rows follow the store too", () => {
    const risk = renewalsAtRisk(book, undefined, empty);
    const id = risk[0]!.policy.id;
    const s = close(empty, outcome(id, "renewed"));
    expect(renewalsAtRisk(book, undefined, s)).toHaveLength(risk.length - 1);
    expect(renewalsWaitingFor(openRenewals(book, s), "employee")
      .some((x) => x.policyId === id)).toBe(false);
  });
});
