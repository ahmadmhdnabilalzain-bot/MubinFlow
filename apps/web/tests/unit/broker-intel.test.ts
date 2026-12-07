import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { INITIAL_SETTINGS } from "../../src/intel/people/modules";
import { initialState } from "../../src/intel/people/state";
import { searchKeywords } from "../../src/tenant/keywords";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * Broker edition, DB6: the people seeds the intelligence screens show
 * read the active company's words, and search drops the Central Bank
 * and exit-rule words for a broker. Every other tenant is unchanged.
 * (Which modules are on, and the sector pickers, belong to F0c.)
 */
const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
const use = (id: string): void => setTenantConfig(config(id));

afterEach(() => { setTenantConfig(null); });

describe("the bank does not move", () => {
  it("starts the people store from the shipped seeds", () => {
    use("zarqan");
    const s = initialState();
    expect(s.settings).toEqual(INITIAL_SETTINGS);
    expect(s.settings.accessSystems).toContain("Core banking");
    expect(Object.keys(s.regulated).length).toBeGreaterThan(0);
    expect(s.endings[0]!.regulated).toBe("material-risk-taker");
    expect(JSON.stringify(s.decisions)).toContain("relationship manager");
  });

  it("keeps every keyword", () => {
    use("zarqan");
    const kw = "legislation fta central bank sign off cbuae banks insurers";
    expect(searchKeywords(kw)).toBe(kw);
    expect(searchKeywords(undefined)).toBe("");
  });
});

describe("the broker", () => {
  it("has no regulated people and its own systems list", () => {
    use("sahra");
    const s = initialState();
    expect(s.regulated).toEqual({});
    expect(s.endings.every((e) => e.regulated === "none")).toBe(true);
    expect(s.settings.accessSystems).toContain("Broking system");
    expect(s.settings.accessSystems).not.toContain("Core banking");
  });

  it("reads no bank word in the people seeds the screens show", () => {
    use("sahra");
    const s = initialState();
    const shown = JSON.stringify([s.decisions, s.wiki, s.alumni.map(
      (a) => a.lastJobText), s.pulse.map((p) => p.group),
    s.surveyAnswers.map((p) => p.group)]);
    expect(shown).not.toMatch(
      /teller|deposit|savings|branch|relationship|credit|card settlement/i);
  });

  it("strips the Central Bank and exit-rule words from search", () => {
    use("sahra");
    const out = searchKeywords("legislation fta central bank sign off " +
      "nafis mohre cbuae banks insurers sector regulated exit " +
      "authorised individual non-objection resignation");
    expect(out).not.toMatch(/central bank|cbuae|authorised|non-objection/);
    expect(out).toContain("legislation");
    expect(out).toContain("nafis mohre");
    expect(out).toContain("resignation");
  });
});
