import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { signRule, SIGN_REASON } from "../../src/broker-commission/access";
import {
  linesNeedStep, linesToLookAt, mismatchesToResolve,
} from "../../src/broker-commission/counts";
import {
  checkAll, lineCount, payeeStatements, splitGap, splitTie, totalsOf,
} from "../../src/broker-commission/model";
import { brokerBook } from "../../src/broker-commission/source";
import { stepPlan, stepsFor } from "../../src/broker-commission/steps";

const book = brokerBook();
const cs = checkAll(book, {});
const all = cs.flatMap((c) => c.exceptions);

describe("the step that fits each kind of line", () => {
  it("short or left off: ask, accept, hold, dispute", () => {
    const p = stepPlan({ kind: "missing_policy", difference: fils(41832n) });
    expect(p.steps).toEqual(["chase", "accept", "hold", "dispute"]);
    expect(p.why).toBe("The insurer left this line off its statement.");
    expect(stepPlan({ kind: "wrong_rate", difference: fils(23085n) }).why)
      .toBe("The insurer paid less than we expected.");
  });

  it("overpaid: refund, accept, hold; never ask the insurer to pay", () => {
    const p = stepPlan({ kind: "wrong_rate", difference: fils(-100n) });
    expect(p.steps).toEqual(["refund", "accept", "hold"]);
    expect(p.why).toBe("The insurer paid more than we expected.");
  });

  it("a policy we do not hold: refund, find the policy, hold", () => {
    const p = stepPlan({ kind: "not_in_book", difference: fils(-70380n) });
    expect(p.steps).toEqual(["refund", "own", "hold"]);
    expect(p.why).toContain("a policy we do not hold");
  });

  it("a clawback that differs: dispute, accept, hold, either way", () => {
    for (const d of [4383n, -4383n]) {
      const p = stepPlan({ kind: "clawback", difference: fils(d) });
      expect(p.steps).toEqual(["dispute", "accept", "hold"]);
    }
  });

  it("applies to the real data: Hayat's 703.80 is not chased", () => {
    const e = all.find((y) => y.policyNo === "UNK-2026-99999M")!;
    expect(e.difference).toBe(fils(-70380n));
    expect(stepsFor(e)).toEqual(["refund", "own", "hold"]);
    const najma = all.filter((y) => y.kind === "clawback");
    expect(najma.length).toBeGreaterThan(0);
    for (const c of najma) expect(stepsFor(c)).not.toContain("chase");
  });

  it("offers no step twice and always at least hold", () => {
    for (const e of all) {
      const s = stepsFor(e);
      expect(new Set(s).size).toBe(s.length);
      expect(s).toContain("hold");
    }
  });
});

describe("count sentences", () => {
  it("say one line, two lines", () => {
    expect(linesNeedStep(1)).toBe("1 line needs a step before sign-off.");
    expect(linesNeedStep(2)).toBe("2 lines need a step before sign-off.");
    expect(linesToLookAt(1, 1)).toBe(
      "1 line to look at across 1 statement.");
    expect(linesToLookAt(4, 6)).toBe(
      "4 lines to look at across 6 statements.");
    expect(mismatchesToResolve(1)).toBe("1 mismatch to resolve");
    expect(mismatchesToResolve(3)).toBe("3 mismatches to resolve");
  });

  it("the list and the detail count the same lines", () => {
    for (const c of cs) {
      expect(lineCount(c)).toBe(c.lines.length);
      // What the insurer listed plus the lines it left off.
      const left = c.exceptions.filter((e) => e.kind === "missing_policy");
      expect(lineCount(c)).toBe(c.statement.lines.length + left.length);
    }
    const najma = cs.find((c) => c.statement.id === "stm-najma-2026-10")!;
    expect(lineCount(najma)).toBe(14);
    expect(najma.result.counts.matched).toBe(12);
    expect(najma.exceptions.length).toBe(2);
  });

  it("the figures did not move", () => {
    const t = totalsOf(cs);
    expect(t.received).toBe(fils(1231518n));
    expect(t.expected).toBe(fils(1230438n));
    expect(t.exceptions).toBe(4);
  });
});

describe("why the shares are lower than the commission", () => {
  it("is the commission paid on a policy not in our book", () => {
    const tie = splitTie(cs, payeeStatements(book, cs));
    const g = splitGap(tie);
    expect(g.gap).toBe(fils(70380n));
    expect(g.held).toBe(fils(70380n));
    expect(g.other).toBe(fils(0n));
    expect(tie.people + tie.house).toBe(fils(1161138n));
  });
});

describe("who signs a statement off", () => {
  const seat = (role: string, over = {}) => ({ role, seatGrants: [],
    readOnly: false, ...over }) as never;

  it("the principal broker signs, once every line has a step", () => {
    expect(signRule(seat("gm"), true, 0))
      .toEqual({ show: true, enabled: true, reason: null });
    const w = signRule(seat("gm"), false, 1);
    expect(w).toEqual({ show: true, enabled: false,
      reason: "1 line needs a step first." });
    expect(signRule(seat("gm"), false, 2).reason)
      .toBe("2 lines need a step first.");
  });

  it("the back office and read-only seats see why there is no button", () => {
    const fin = seat("employee", { seatGrants: ["finance_officer"] });
    for (const s of [fin, seat("gm", { readOnly: true }),
      seat("employee", { seatGrants: ["accountant"] })]) {
      expect(signRule(s, true, 0))
        .toEqual({ show: false, enabled: false, reason: SIGN_REASON });
    }
    expect(SIGN_REASON).toBe("Only the principal broker signs off a " +
      "statement.");
  });
});
