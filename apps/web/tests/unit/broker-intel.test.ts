import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { INTEL_INITIAL } from "../../src/demo/intel-state";
import { gateOf, moduleDef } from "../../src/intel/workforce/modules";
import {
  PROFILE_DEFAULTS,
  startingSettings,
} from "../../src/intel/workforce/types";
import {
  INITIAL_SETTINGS,
  initialSettings,
  MODULES,
  modulesShown,
} from "../../src/intel/people/modules";
import { initialState } from "../../src/intel/people/state";
import { searchKeywords } from "../../src/tenant/keywords";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * Broker edition, DB6: the intelligence and governance screens give a
 * broker its own starting point (no bank exit steps, no sector target,
 * no bank or authority word in search) and leave every other tenant
 * exactly as it was.
 */
const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
const use = (id: string): void => setTenantConfig(config(id));

afterEach(() => { setTenantConfig(null); });

describe("the bank (and every non-broker tenant) does not move", () => {
  it("starts workforce intelligence from the bank preset", () => {
    expect(INTEL_INITIAL.intel.settings).toEqual(PROFILE_DEFAULTS.bank);
    for (const sector of ["bank", "insurer", "sme"]) {
      expect(startingSettings(sector)).toEqual(PROFILE_DEFAULTS.bank);
    }
  });

  it("keeps the ten people modules and the regulated exit switch on", () => {
    use("zarqan");
    expect(initialSettings()).toBe(INITIAL_SETTINGS);
    expect(modulesShown()).toBe(MODULES);
    expect(modulesShown().length).toBe(10);
    expect(INITIAL_SETTINGS.flags["exit.regulated"]).toBe(true);
    const s = initialState();
    expect(Object.keys(s.regulated).length).toBeGreaterThan(0);
    expect(s.endings[0]!.regulated).toBe("material-risk-taker");
  });

  it("keeps every keyword, and the module gate lines", () => {
    use("zarqan");
    const kw = "legislation fta central bank sign off cbuae banks insurers";
    expect(searchKeywords(kw)).toBe(kw);
    expect(searchKeywords(undefined)).toBe("");
    const m = moduleDef("intel.emiratisation");
    expect(gateOf(m, "bank")).toBe(m.gate);
    expect(gateOf(m, "bank")).toContain("CBUAE");
  });
});

describe("the broker", () => {
  it("starts workforce intelligence on the private-sector preset", () => {
    const s = startingSettings("broker");
    expect(s.regime).toBe("MOHRE_50");
    expect(s.targetBps).toBeNull();
    expect(s.regulatedRolesOn).toBe(false);
    expect(JSON.stringify(s)).not.toMatch(/CBUAE|central bank/i);
  });

  it("has no regulated exit module, no regulated people, own systems",
    () => {
      use("sahra");
      expect(modulesShown().some((m) => m.id === "exit.regulated"))
        .toBe(false);
      expect(modulesShown().length).toBe(9);
      const s = initialState();
      expect(s.settings.flags["exit.regulated"]).toBe(false);
      expect(s.settings.flags["exit.knowledge"]).toBe(true);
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

  it("drops the sector target and exit steps from the gate lines", () => {
    for (const id of ["intel.whatif", "intel.emiratisation"] as const) {
      const g = gateOf(moduleDef(id), "broker");
      expect(g).not.toMatch(/CBUAE|F&P|Fit and Proper|Central Bank/i);
      expect(g.length).toBeGreaterThan(20);
    }
    expect(gateOf(moduleDef("intel.pay-equity"), "broker"))
      .toBe(moduleDef("intel.pay-equity").gate);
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
