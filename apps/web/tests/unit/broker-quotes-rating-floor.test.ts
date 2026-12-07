import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { motorResults } from "../../src/broker-quotes/panel";
import { brokerBook } from "../../src/broker-quotes/source";
import { seedQuotations } from "../../src/broker-quotes/seed";

/**
 * Fictional demo rating: each insurer has its own minimum premium, so
 * an older or low-value car no longer costs the same everywhere.
 */
const old = { line: "motor", use: "private", driverAge: 35,
  yearsNoClaim: 0, cover: "comprehensive", emirate: "dubai",
  vehicleClass: "sedan", valueFils: fils(3_000_000n), year: 2015 } as const;

describe("per-insurer minimum premium", () => {
  it("an 11-year-old car: three insurers, three different premiums", () => {
    const ok = motorResults(old, 2026, {}).flatMap((r) =>
      r.eligible ? [r] : []);
    expect(ok.map((r) => [r.insurerId, r.premium])).toEqual([
      ["ins-najma", fils(150_000n)], ["ins-wahat", fils(142_000n)],
      ["ins-mizan", fils(156_000n)]]);
    expect(new Set(ok.map((r) => r.total)).size).toBe(3);
  });

  it("qt-002's three options no longer share one price", () => {
    const q = seedQuotations(brokerBook()).quotes
      .find((x) => x.id === "qt-002")!;
    expect(q.options.map((o) => o.premium)).toEqual(
      [fils(136_000n), fils(142_000n), fils(150_000n)]);
  });
});
