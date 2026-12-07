import { describe, expect, it } from "vitest";
import { enabled as enabledIn } from "@payroll/tenant";
import { contractProblems } from "../../src/components/explain/types";
import { buildInsights, GROWTH_BASE_MIN_BPS, LINES, lineOf, ratioBps }
  from "../../src/broker-insights/model";
import { brokerBook } from "../../src/broker-insights/source";
import {
  cashExplain,
  churnExplain,
  crossExplain,
  growthExplain,
  inForceExplain,
  leadExplain,
  newBusinessExplain,
  monthExplain,
  perEffortExplain,
  ratioExplain,
  retentionExplain,
  shareExplain,
  type CashKind,
} from "../../src/broker-insights/explain";
import { pctText } from "../../src/broker-insights/fmt";
import { AR, EN, sayIn } from "../../src/broker-insights/words";
import { registry } from "../../src/kernel/registry";

const book = brokerBook();
const ins = buildInsights(book);
const say = sayIn("en");
const sum = (xs: readonly bigint[]): bigint => xs.reduce((n, x) => n + x, 0n);
const live = (p: { id: string; status: string }): boolean =>
  (p.status === "live" || p.status === "renewal-due") &&
  !p.id.endsWith("-prev");

describe("book of business", () => {
  it("in-force premium is the sum of the policies in force today", () => {
    const now = book.policies.filter((p) => p.start <= book.today &&
      book.today <= p.end && !(p.cancelledOn !== undefined &&
        p.cancelledOn <= book.today));
    expect(ins.book.nowCount).toBe(now.length);
    expect(ins.book.nowFils).toBe(sum(now.map((p) => p.premiumFils)));
  });

  it("the lines and the insurers each add up to the whole", () => {
    expect(sum(ins.book.byLine.map((l) => l.fils)))
      .toBe(ins.book.nowFils);
    expect(sum(ins.book.byInsurer.map((l) => l.fils)))
      .toBe(ins.book.nowFils);
    const bps = ins.book.byLine.reduce((n, l) => n + l.shareBps, 0);
    expect(Math.abs(bps - 10000)).toBeLessThanOrEqual(ins.book.byLine.length);
  });

  it("twelve months, oldest first, ending in the demo month", () => {
    expect(ins.book.months).toHaveLength(12);
    expect(ins.book.months[11]?.month).toBe(book.today.slice(0, 7));
    const months = ins.book.months.map((m) => m.month);
    expect([...months].sort()).toEqual(months);
    const written = ins.book.months.reduce((n, m) => n + m.written, 0);
    const inWindow = book.policies.filter((p) =>
      months.includes(p.issuedOn.slice(0, 7))).length;
    expect(written).toBe(inWindow);
  });

  it("growth is worked out in whole basis points, half up", () => {
    const b = ins.book;
    const diff = b.nowFils - b.yearAgoFils;
    expect(b.growthBps).toBe(Number((diff * 10000n * 2n + b.yearAgoFils) /
      (b.yearAgoFils * 2n)));
    expect(pctText(1234)).toBe("12.3%");
    expect(pctText(-250)).toBe("−2.5%");
    expect(pctText(1234, true)).toBe("+12.3%");
    expect(ratioBps(1n, 0n)).toBe(0);
    expect(ratioBps(1n, 3n)).toBe(3333);
  });
});

describe("the headline against a year ago", () => {
  it("compares only when the year-ago base is a quarter of today's", () => {
    const b = ins.book;
    expect(b.growthComparable).toBe(b.yearAgoFils * 10000n >=
      b.nowFils * BigInt(GROWTH_BASE_MIN_BPS));
    // This sample book's year-ago base is thin, so it shows new business.
    expect(b.growthComparable).toBe(false);
  });

  it("new business is the first terms issued in the last 12 months", () => {
    const b = ins.book;
    const first = book.policies.filter((p) =>
      p.renewsPolicyId === undefined && p.issuedOn <= book.today &&
      p.issuedOn > `${Number(book.today.slice(0, 4)) - 1}${
        book.today.slice(4)}`);
    expect(b.newCount).toBeGreaterThan(0);
    expect(b.newCount).toBeLessThanOrEqual(first.length + 1);
    expect(b.newFils).toBeGreaterThan(0n);
  });
});

describe("insurer profitability", () => {
  it("one row per insurer, ranked once each by commission per unit", () => {
    expect(ins.insurers).toHaveLength(book.insurers.length);
    const ranks = ins.insurers.map((r) => r.rank).sort((a, b) => a - b);
    expect(ranks).toEqual(ins.insurers.map((_, i) => i + 1));
    const byRank = [...ins.insurers].sort((a, b) => a.rank - b.rank);
    for (let i = 1; i < byRank.length; i++) {
      expect(byRank[i - 1]!.perEffortFils >= byRank[i]!.perEffortFils)
        .toBe(true);
    }
  });

  it("commission earned equals the expected commission on the book", () => {
    expect(sum(ins.insurers.map((r) => r.commissionFils)))
      .toBe(sum(book.expectedCommissions.map((x) => x.expectedFils)));
    expect(ins.insurers.reduce((n, r) => n + r.claimsCount, 0))
      .toBe(book.claims.length);
  });

  it("commission per unit is the commission over the effort units", () => {
    for (const r of ins.insurers) {
      expect(r.effort).toBe(r.policies + r.endorsements + 3 * r.claimsCount);
      if (r.effort > 0) {
        const q = r.commissionFils / BigInt(r.effort);
        expect(r.perEffortFils >= q && r.perEffortFils <= q + 1n).toBe(true);
      }
    }
  });
});

describe("retention", () => {
  it("counts renewed and lapsed terms that ended in the last year", () => {
    const ended = book.policies.filter((p) => p.end >= ins.retention.from &&
      p.end <= book.today);
    const renewed = ended.filter((p) => p.status === "renewed").length;
    const lapsed = ended.filter((p) => p.status === "lapsed").length;
    expect(ins.retention.total.renewed).toBe(renewed);
    expect(ins.retention.total.lapsed).toBe(lapsed);
    expect(ins.retention.total.rateBps)
      .toBe(ratioBps(BigInt(renewed), BigInt(renewed + lapsed)));
    expect(ins.retention.byLine.reduce((n, l) => n + l.renewed, 0))
      .toBe(renewed);
  });

  it("the policies ending in 90 days are the live ones, all counted", () => {
    const horizon = ins.churn.length;
    const soon = book.policies.filter((p) => live(p) &&
      p.end >= book.today && ins.churn.some((c) => c.policyId === p.id));
    expect(soon).toHaveLength(horizon);
    expect(ins.retention.dueSoon).toBe(horizon);
  });
});

describe("cash flow by line", () => {
  it("outstanding is billed less collected, line by line and in all", () => {
    for (const l of ins.cash.lines) {
      expect(l.outstandingFils).toBe(l.billedFils - l.collectedFils);
    }
    expect(ins.cash.lines.map((l) => l.line)).toEqual([...LINES]);
    const t = ins.cash.totals;
    expect(t.billedFils).toBe(sum(ins.cash.lines.map((l) => l.billedFils)));
    expect(t.outstandingFils).toBe(t.billedFils - t.collectedFils);
  });

  it("past due is the unpaid part of invoices past their due date", () => {
    const due = book.invoices.filter((i) => (i.status === "invoiced" ||
      i.status === "link-sent" || i.status === "part-paid" ||
      i.status === "overdue") && i.dueOn < book.today);
    expect(ins.cash.pastDueCount).toBe(due.length);
    expect(ins.cash.totals.pastDueFils).toBeGreaterThan(0n);
    expect(ins.cash.totals.pastDueFils).toBeLessThanOrEqual(
      sum(due.map((i) => i.totalFils)));
  });

  it("monthly collections add up to the payments in those months", () => {
    const months = ins.cash.months.map((m) => m.month);
    const inWindow = book.payments.filter((p) =>
      months.includes(p.at.slice(0, 7)));
    expect(sum(ins.cash.months.flatMap((m) => LINES.map(
      (l) => m.collected[l])))).toBe(sum(inWindow.map((p) =>
      p.amountFils)));
  });

  it("the line of a policy follows the commission lines", () => {
    expect(lineOf({ kind: "motor_third_party" })).toBe("motor");
    expect(lineOf({ kind: "medical_family" })).toBe("medical_individual");
    expect(lineOf({ kind: "medical_group" })).toBe("medical_group");
  });
});

describe("lead scores", () => {
  it("ranked high to low, each score the sum of its factors", () => {
    expect(ins.leads.length).toBeGreaterThan(0);
    const scores = ins.leads.map((l) => l.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    for (const l of ins.leads) {
      expect(l.score).toBe(Math.min(100,
        l.factors.reduce((n, f) => n + f.points, 0)));
      for (const f of l.factors) {
        expect(f.points).toBeGreaterThanOrEqual(0);
        expect(f.points).toBeLessThanOrEqual(f.max);
      }
      expect(l.band).toBe(l.score >= 60 ? "high"
        : l.score >= 35 ? "medium" : "low");
    }
  });

  it("a referral with a firm budget outscores a cold call with none", () => {
    const o = book.opportunities.find((x) => x.stage !== "issued")!;
    const mk = (source: typeof o.facts.source,
      budget: typeof o.facts.budgetSignal): number =>
      buildInsights({ ...book, opportunities: [{ ...o, facts: {
        ...o.facts, source, budgetSignal: budget } }] }).leads[0]!.score;
    expect(mk("referral", "firm")).toBeGreaterThan(mk("cold_call", "none"));
  });

  it("an issued opportunity is not a lead", () => {
    for (const o of book.opportunities.filter((x) => x.stage === "issued")) {
      expect(ins.leads.some((l) => l.opportunityId === o.id)).toBe(false);
    }
  });
});

describe("renewal risk", () => {
  it("lists live policies ending within 90 days, riskiest first", () => {
    expect(ins.churn.length).toBeGreaterThan(0);
    for (const r of ins.churn) {
      const p = book.policies.find((x) => x.id === r.policyId)!;
      expect(["live", "renewal-due"]).toContain(p.status);
      expect(r.daysLeft).toBeGreaterThanOrEqual(0);
      expect(r.daysLeft).toBeLessThanOrEqual(90);
      expect(r.score).toBe(r.factors.reduce((n, f) => n + f.points, 0));
    }
    const scores = ins.churn.map((r) => r.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });

  it("a past-due invoice of the client is 25 points, none is 0", () => {
    for (const r of ins.churn) {
      const past = book.invoices.some((i) => i.clientId === r.clientId &&
        (i.status === "invoiced" || i.status === "link-sent" ||
          i.status === "part-paid" || i.status === "overdue") &&
        i.dueOn < book.today);
      expect(r.factors.find((f) => f.id === "pastdue")!.points)
        .toBe(past ? 25 : 0);
    }
  });
});

describe("cross-sell", () => {
  it("motor without medical and the reverse, never both for one client",
    () => {
      const ids = ins.cross.map((r) => r.clientId);
      expect(new Set(ids).size).toBe(ids.length);
      const lives = book.policies.filter(live);
      for (const r of ins.cross) {
        const has = (motor: boolean): boolean => lives.some((p) =>
          (lineOf(p) === "motor") === motor &&
          (p.clientId === r.clientId ||
            p.coveredClientIds.includes(r.clientId)));
        if (r.direction === "motor_to_medical") {
          expect(has(true)).toBe(true);
          expect(has(false)).toBe(false);
        } else {
          expect(has(false)).toBe(true);
          expect(lives.some((p) => lineOf(p) === "motor" &&
            p.clientId === r.clientId)).toBe(false);
        }
      }
    });

  it("has rows in both directions", () => {
    expect(ins.cross.some((r) => r.direction === "motor_to_medical"))
      .toBe(true);
    expect(ins.cross.some((r) => r.direction === "medical_to_motor"))
      .toBe(true);
  });
});

describe("every figure explains itself", () => {
  const name = (s: string): string => s;
  const kinds: CashKind[] = ["billed", "collected", "outstanding", "pastDue",
    "commission", "statement"];
  it("each working passes the explain contract and its sums add up", () => {
    const all = [
      inForceExplain(say, ins.book, name),
      growthExplain(say, ins.book),
      newBusinessExplain(say, ins.book),
      ...ins.book.months.map((m) => monthExplain(say, m.month, m.month,
        m.written, m.writtenFils)),
      ...ins.book.byLine.map((s) => shareExplain(say, s.id, s,
        ins.book.nowFils)),
      ...ins.insurers.flatMap((r) => [
        perEffortExplain(say, r.insurerId, r, ins.insurers.length),
        ratioExplain(say, r.insurerId, r)]),
      retentionExplain(say, ins.retention.total, "all"),
      ...ins.retention.byLine.map((r) => retentionExplain(say, r, r.line)),
      ...ins.cash.lines.flatMap((row) => kinds.map((k) =>
        cashExplain(say, k, row, row.line))),
      ...ins.leads.map((r) => leadExplain(say, r, { source: name,
        budget: name, line: r.line })),
      ...ins.churn.map((r) => churnExplain(say, r, r.clientId)),
      ...ins.cross.map((r) => crossExplain(say, r, r.clientId)),
    ];
    expect(all.length).toBeGreaterThan(50);
    const ids = new Set<string>();
    for (const e of all) {
      expect([e.id, contractProblems(e)]).toEqual([e.id, []]);
      expect(ids.has(e.id)).toBe(false);
      ids.add(e.id);
    }
  });
});

describe("words and the module", () => {
  it("English and Arabic have the same keys and placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    const holes = (t: string): string[] =>
      [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "").sort();
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect([k, holes(AR[k])]).toEqual([k, holes(EN[k])]);
    }
  });

  it("no word says approved, complies or names a competitor", () => {
    const all = [...Object.values(EN), ...Object.values(AR)].join(" ");
    expect(all).not.toMatch(/approv|complian|certif|keka/i);
  });

  it("is on for a broker only", () => {
    const m = registry().modules;
    const on = (profile: string): boolean => enabledIn(
      { modules: {}, sector: { profile } } as never, "broker-insights", m);
    expect(on("broker")).toBe(true);
    for (const other of ["bank", "insurer", "sme"]) {
      expect(on(other)).toBe(false);
    }
  });
});
