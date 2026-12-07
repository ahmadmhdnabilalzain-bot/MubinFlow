import { describe, expect, it } from "vitest";
import {
  enabled,
  LAYERS,
  lintPack,
  PACKS,
  resolvePack,
  resolveSector,
  SECTOR_PROFILES,
  type ModuleManifest,
} from "../src/index";

/**
 * The broker sector (broker edition, F0a). A broker places risk with
 * insurers and earns commission; it carries no risk, so it is a sector
 * of its own, not the insurer layer. The other sectors do not move.
 */
const MANIFESTS: ModuleManifest[] = [
  { id: "commissions", sectors: ["insurer", "broker"] },
  { id: "regulated-roles", sectors: ["insurer", "broker"] },
  { id: "sales-commission", sectors: ["bank"] },
  { id: "labour", sectors: ["sme"] },
  { id: "any-sector" },
];
const on = (sector: (typeof SECTOR_PROFILES)[number]): string[] => {
  const c = resolveSector(sector);
  return MANIFESTS.filter((m) => enabled(c, m.id, MANIFESTS))
    .map((m) => m.id);
};

describe("the broker sector profile", () => {
  it("is a listed profile with its own layer", () => {
    expect(SECTOR_PROFILES).toContain("broker");
    expect(LAYERS["sector-broker@1"]).toBeDefined();
    expect(resolveSector("broker").sector.profile).toBe("broker");
  });

  it("says broker words, not the insurer's or the bank's", () => {
    const c = resolveSector("broker");
    expect(c.words.theEmployer).toBe("the broker");
    expect(c.words.TheEmployer).toBe("The broker");
    expect(c.words.site).toBe("office");
    expect(c.words.sites).toBe("offices");
    expect(JSON.stringify(c.words)).not.toMatch(/insurer|the bank\b/);
    expect(c.wordsAr.theEmployer).not.toBe(
      resolveSector("insurer").wordsAr.theEmployer);
  });

  it("states no verdict on the salary-file route", () => {
    const c = resolveSector("broker");
    expect(c.payroll.wps).toBe("unconfirmed");
    expect(c.payroll.wageDueDate).toBe("unconfirmed");
  });

  it("keeps the commission and role registers on", () => {
    const c = resolveSector("broker");
    expect(c.modules["commissions"]?.enabled).toBe(true);
    expect(c.modules["regulated-roles"]?.enabled).toBe(true);
    expect(c.regulated.enabled).toBe(true);
  });
});

describe("module defaults per sector", () => {
  it("the broker has the commission and role registers, no bank or " +
    "small-company module", () => {
    expect(on("broker")).toEqual(["commissions", "regulated-roles",
      "any-sector"]);
  });

  it("bank, insurer and sme keep their defaults", () => {
    expect(on("bank")).toEqual(["sales-commission", "any-sector"]);
    expect(on("sme")).toEqual(["labour", "any-sector"]);
    // The insurer layer keeps commissions OFF until the company enters
    // its plan terms (register IN01); the demo insurer pack turns it on.
    expect(on("insurer")).toEqual(["regulated-roles", "any-sector"]);
  });
});

describe("the Sahra demo insurance broker pack", () => {
  const pack = PACKS["sahra"]!;
  const config = (): ReturnType<typeof resolveSector> => {
    const r = resolvePack(pack);
    if (!r.ok) throw new Error(JSON.stringify(r.problems));
    return r.config;
  };

  it("is bundled and extends the broker layer", () => {
    expect(pack.manifest.extends).toEqual(["base@1", "sector-broker@1"]);
    expect(config().sector.profile).toBe("broker");
    expect(config().kind).toBe("sandbox");
  });

  it("is a fictional Dubai company with its own words", () => {
    const c = config();
    expect(c.identity.name).toBe("Sahra Demo Insurance Brokers");
    expect(c.identity.name).toMatch(/\bDemo\b/);
    expect(c.identity.emirate).toBe("Dubai");
    expect(c.words.employer).toBe(c.identity.name);
    expect(c.words.theEmployer).toBe("the broker");
  });

  it("lints clean", () => {
    const known = MANIFESTS.map((m) => m.id);
    expect(lintPack(pack, { knownModules: known })).toEqual([]);
  });

  it("carries no other client's name", () => {
    const text = JSON.stringify(config());
    expect(text).not.toMatch(/Zarqan|Najma|Mirsal|El Nilein/);
    for (const id of ["zarqan", "najma", "mirsal", "elnilein"]) {
      expect(JSON.stringify(resolvePack(PACKS[id]!)))
        .not.toContain("Sahra");
    }
  });
});
