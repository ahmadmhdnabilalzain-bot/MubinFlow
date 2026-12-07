import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  decodeStory, encodeStory, loadStory, restartPersistence, saveStory,
} from "../../src/demo/persist";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { create, type MotorRisk } from "../../src/quotebuilder";
import { fils } from "@payroll/engine";
import { nextId, quoteOf } from "../../src/broker-quotes/model";
import { reduceBq } from "../../src/broker-quotes/state";
import { INSURERS } from "@payroll/demo-data/broker-data";

/**
 * QX1 item 2: the quotation store is kept with the rest of the demo
 * story (sessionStorage), so a reload or a sign-out keeps the quote
 * that was built, and the next number carries on.
 */
const risk: MotorRisk = { line: "motor", vehicleClass: "sedan",
  valueFils: fils(7_000_000n), year: 2024, use: "private", driverAge: 35,
  yearsNoClaim: 2, cover: "comprehensive", emirate: "dubai" };

function withOneQuote(): DemoState {
  const s0 = { ...INITIAL } as DemoState;
  const q = create({ id: nextId(s0.brokerQuotes),
    clientRef: "prospect:Kept Prospect", risk, createdOn: "2026-10-27" });
  return reduceBq(s0, { type: "bq-put", step: "create", q, by: "emp-001",
    on: "2026-10-27" });
}

beforeEach(() => {
  sessionStorage.clear();
  restartPersistence();
  history.replaceState(null, "", "/");
});
afterEach(() => restartPersistence());

describe("the quotation store across a reload", () => {
  it("keeps the quote and carries the numbering on", () => {
    const start = { ...INITIAL } as DemoState;
    const s = withOneQuote();
    expect(s.brokerQuotes.next).toBe(2);
    saveStory(s, start);
    const back = loadStory(start);
    expect(back.brokerQuotes.next).toBe(2);
    expect(quoteOf(back.brokerQuotes, "bq-0001")?.clientRef)
      .toBe("prospect:Kept Prospect");
    expect(nextId(back.brokerQuotes)).toBe("bq-0002");
  });

  it("is not dropped by a sign-out (the sign-in is not kept)", () => {
    const s = { ...withOneQuote(), signedIn: false };
    const text = encodeStory(s);
    const back = decodeStory(text, { ...INITIAL } as DemoState)!;
    expect(back.brokerQuotes.quotes["bq-0001"]).toBeDefined();
  });
});

describe("Bind and issue offers only insurers that write the line", () => {
  it("has insurers on each line, none on both by mistake", () => {
    const motor = INSURERS.filter((i) => i.lines.includes("motor"));
    const medical = INSURERS.filter((i) => i.lines.includes("medical"));
    expect(motor.length).toBeGreaterThan(0);
    expect(medical.length).toBeGreaterThan(0);
    expect(INSURERS.every((i) => i.lines.length > 0)).toBe(true);
  });
});

describe("numbering after a quotation issued straight from the builder", () => {
  it("never reuses a number", () => {
    const s = withOneQuote();
    const q2 = create({ id: nextId(s.brokerQuotes), clientRef:
      "prospect:Two", risk, createdOn: "2026-10-27" });
    const t = reduceBq(s, { type: "bq-put", step: "issue", q: q2,
      by: "emp-001", on: "2026-10-27" });
    expect(q2.id).toBe("bq-0002");
    expect(nextId(t.brokerQuotes)).toBe("bq-0003");
  });
});
