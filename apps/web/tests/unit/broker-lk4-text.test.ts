import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  countOf, dayWords, plainTitle, staffName, whenWords,
} from "../../src/broker-links/text";
import { setTenantConfig } from "../../src/tenant/tenant";

beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
});
afterEach(() => setTenantConfig(null));

describe("words for dates, counts and people", () => {
  it("a date reads as words, never as ISO", () => {
    expect(dayWords("2026-10-26")).toBe("26 October 2026");
    expect(dayWords("2020-10-07")).toBe("7 October 2020");
    expect(dayWords("2026-10-09T08:06")).toBe("9 October 2026");
    expect(dayWords("")).toBe("");
  });

  it("a timestamp carries its time of day", () => {
    expect(whenWords("2026-10-26T08:06")).toBe("26 October 2026, 08:06");
    expect(whenWords("2020-10-09 17:03")).toBe("9 October 2020, 17:03");
    expect(whenWords("2026-10-26")).toBe("26 October 2026");
  });

  it("counts take the right noun", () => {
    expect(countOf(1, "invoice", "invoices")).toBe("1 invoice");
    expect(countOf(2, "invoice", "invoices")).toBe("2 invoices");
    expect(countOf(0, "invoice", "invoices")).toBe("0 invoices");
  });

  it("a staff slot is a person's name, not a code", () => {
    for (const slot of ["PR-01", "PR-03", "AH-01", "AH-02", "PB-01"]) {
      const n = staffName(slot);
      expect(n).not.toBe(slot);
      expect(n).not.toMatch(/\d/);
    }
    expect(staffName("PB-01")).toBe("Yousef Al Hammadi");
    expect(staffName("XX-99")).toBe("XX-99");
  });

  it("a sample document title reads in plain case", () => {
    expect(plainTitle("Emirates ID (SAMPLE)")).toBe("Emirates ID (sample)");
    expect(plainTitle("Policy schedule POL-076 (SAMPLE)"))
      .toBe("Policy schedule POL-076 (sample)");
  });
});
