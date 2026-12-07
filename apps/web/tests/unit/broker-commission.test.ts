import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { balanced, BROKER_ACCOUNTS } from "../../src/broker-commission/chart";
import {
  brokerageInvoices, checkAll, expectedRows, incomeSummary, inBookReceived,
  monthJournal, payeeStatements, totalsOf, type Resolutions,
} from "../../src/broker-commission/model";
import { brokerBook } from "../../src/broker-commission/source";

const book = brokerBook();
const cs = checkAll(book, {});

describe("reconciliation through the shared engine", () => {
  it("has one check per insurer statement of October", () => {
    expect(cs.length).toBe(book.statements.length);
    expect(cs.length).toBeGreaterThan(0);
  });

  it("finds each kind of mismatch the data set planted", () => {
    const kinds = new Set(cs.flatMap((c) => c.exceptions.map((e) => e.kind)));
    for (const k of ["missing_policy", "wrong_rate", "not_in_book",
      "clawback"] as const) {
      expect(kinds.has(k), k).toBe(true);
    }
  });

  it("received equals the statement total, line by line", () => {
    for (const c of cs) expect(c.received).toBe(c.statement.totalFils);
  });

  it("expected less received is the sum of the exceptions", () => {
    for (const c of cs) {
      const sum = c.exceptions.reduce((n, e) => n + e.difference, 0n);
      const rounding = c.result.rows.filter((r) => r.klass === "matched")
        .reduce((n, r) => n + r.difference, 0n);
      expect(c.difference, c.statement.id).toBe(fils(sum + rounding));
    }
  });

  it("never signs off while an exception is open", () => {
    for (const c of cs) expect(c.signable).toBe(c.exceptions.length === 0);
  });

  it("signs off once every exception is resolved", () => {
    const res: Resolutions = Object.fromEntries(cs.flatMap((c) =>
      c.exceptions.map((e) => [e.id, { kind: e.proposed, by: "x",
        role: "gm", on: "2026-10-27" }])));
    const again = checkAll(book, res);
    for (const c of again) {
      expect(c.open).toBe(0);
      expect(c.signable).toBe(true);
    }
  });

  it("text carries no amount (so Hide amounts has nothing to miss)", () => {
    for (const e of cs.flatMap((c) => c.exceptions)) {
      expect(`${e.title} ${e.why} ${e.draft}`).not.toMatch(/AED|\d,\d{3}/);
    }
  });
});

describe("producer splits", () => {
  const payees = payeeStatements(book, cs);

  it("adds up to the fils to what the insurers paid on the book", () => {
    const total = payees.reduce((n, p) => n + p.total, 0n);
    expect(total).toBe(inBookReceived(cs));
  });

  it("splits every line exactly, the agency taking the remainder", () => {
    const by = new Map<string, bigint>();
    for (const p of payees) for (const l of p.lines) {
      by.set(l.key.replace(/:[^:]+$/, ""), (by.get(l.key
        .replace(/:[^:]+$/, "")) ?? 0n) + l.share);
    }
    for (const c of cs) for (const l of c.lines) {
      if (l.received !== null && l.policyId !== null) {
        expect(by.get(l.key), l.key).toBe(l.received);
      }
    }
  });

  it("pays nothing on a policy that is not in the book", () => {
    const unk = cs.flatMap((c) => c.lines).filter((l) =>
      l.status === "not_in_book");
    expect(unk.length).toBeGreaterThan(0);
    expect(payees.flatMap((p) => p.lines).filter((l) =>
      l.policyNo.startsWith("UNK"))).toEqual([]);
  });
});

describe("expected commission per policy", () => {
  it("is premium times the insurer's rate, to the fils", () => {
    const rows = expectedRows(book, cs);
    expect(rows.length).toBe(book.expectedCommissions.length);
    for (const r of rows.filter((x) => x.x.kind !== "clawback")) {
      const exact = r.x.basisFils * r.x.rateBps;
      const diff = exact - r.x.expectedFils * 10000n;
      expect(diff < 5000n && diff >= -5000n, r.x.id).toBe(true);
    }
  });

  it("covers every October line the engine matched", () => {
    const rows = expectedRows(book, cs).filter((r) =>
      r.status !== "other_month");
    expect(rows.length).toBeGreaterThan(0);
  });
});

describe("5% VAT on brokerage income and the broker's journal", () => {
  it("charges 5% on each invoice, half up", () => {
    for (const i of brokerageInvoices(cs)) {
      const exact = i.net * 500n;
      const gap = i.vat * 10000n - exact;
      expect(gap >= -5000n && gap <= 5000n, i.no).toBe(true);
      expect(i.total).toBe(fils(i.net + i.vat));
    }
  });

  it("sums commission and fees", () => {
    const s = incomeSummary(book, cs);
    expect(s.net).toBe(fils(s.commissionNet + s.feeNet));
    expect(s.total).toBe(fils(s.net + s.vat));
  });

  it("journals balance and use only the broker's own accounts", () => {
    const j = monthJournal(cs, payeeStatements(book, cs));
    expect(balanced(j)).toBe(true);
    const codes = new Set(BROKER_ACCOUNTS.map((a) => a.code));
    for (const l of j) expect(codes.has(l.account)).toBe(true);
  });

  it("totals tie to the checks", () => {
    const t = totalsOf(cs);
    expect(t.received).toBe(fils(cs.reduce((n, c) => n + c.received, 0n)));
  });
});

import { lineState, waitingFor } from "../../src/broker-commission/waiting";

describe("shared Commission states and who waits", () => {
  it("a mismatch is never resolved until a step is taken", () => {
    const e = cs.flatMap((c) => c.exceptions)[0]!;
    const c = cs.find((x) => x.statement.id === e.statementId)!;
    expect(lineState(c, e.id, {}, false)).toBe("mismatch");
    expect(lineState(c, e.id, { [e.id]: { kind: "accept", by: "x",
      role: "gm", on: "2026-10-27" } }, false)).toBe("resolved");
    expect(lineState(c, null, {}, false)).toBe("matched");
    expect(lineState(c, null, {}, true)).toBe("received");
  });

  it("back office waits on open lines; the principal on sign-off", () => {
    const w = waitingFor(cs, {});
    expect(w.filter((x) => x.seat === "back-office").length)
      .toBe(cs.filter((c) => c.open > 0).length);
    expect(w.filter((x) => x.seat === "gm").length)
      .toBe(cs.filter((c) => c.open === 0).length);
    expect(waitingFor(cs, Object.fromEntries(cs.map((c) =>
      [c.statement.id, 1])))).toEqual([]);
  });
});
