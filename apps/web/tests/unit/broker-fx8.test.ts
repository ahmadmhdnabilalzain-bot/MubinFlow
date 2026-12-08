import { describe, expect, it } from "vitest";
import { ONLINE_QUOTE_SEEDS } from "@payroll/demo-data/broker/online-quotes";
import { SEEDED_JOURNEYS } from "../../src/broker-funnel/seed";
import { seenOf } from "../../src/broker-funnel/seen";
import { handlerName } from "../../src/broker-medical-claims/handler";
import { handlerWord } from "../../src/broker-medical-claims/words";

/** FX8: the seeded online quotes and the real handler's name. */
describe("unfinished online quotes (seeded, fictional)", () => {
  it("has three to four, every one fictional and unpaid", () => {
    expect(SEEDED_JOURNEYS.length).toBeGreaterThanOrEqual(3);
    expect(SEEDED_JOURNEYS.length).toBeLessThanOrEqual(4);
    for (const j of SEEDED_JOURNEYS) {
      expect(j.status).not.toBe("paid");
      expect(j.about.name).toContain("Demo");
      expect(j.startedOn).toMatch(/^2026-10-\d\d$/);
      expect(j.id).toMatch(/^fj-seed-/);
    }
    expect(new Set(SEEDED_JOURNEYS.map((j) => j.id)).size)
      .toBe(ONLINE_QUOTE_SEEDS.length);
  });

  it("shows the car, and the cheapest price once quotes were shown", () => {
    for (const j of SEEDED_JOURNEYS) {
      const seen = seenOf(j);
      expect(seen.car).toContain(j.car.make);
      if (j.step === "car") expect(seen.cheapestFils).toBeNull();
      else expect(seen.cheapestFils).toBeGreaterThan(0);
    }
  });
});

describe("handlerName", () => {
  const nameOf = (emp: string): string =>
    emp === "emp-019" ? "Jerome Castillo" : emp;
  it("names the person behind a staff slot", () => {
    expect(handlerName("AH-02", nameOf)).toBe("Jerome Castillo");
  });
  it("keeps an outside party's word", () => {
    expect(handlerName("tpa", nameOf)).toBe("Administrator");
  });
  it("falls back to the job word for a slot with no person", () => {
    expect(handlerName("XX-09", nameOf)).toBe(handlerWord("XX-09"));
  });
});
