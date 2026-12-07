import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { restartPersistence, storyKey } from "../../src/demo/persist";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { sectorOfAddress } from "../../src/intel/governance/modules";
import { modeOf } from "../../src/ledger/sources";
import { enabled } from "../../src/tenant/modules";
import { regulator, regulatorIn, theEmployer, TheEmployer }
  from "../../src/tenant/say";
import { setTenantConfig, tenantIdOf, words } from "../../src/tenant/tenant";
import { workforceOf } from "../../src/tenant/workforce";
import { activeWorkforce } from "@payroll/demo-data/workforce";

/**
 * The broker company (broker edition, F0a): selectable by address, its
 * own sector answers, and no change for the other companies. A broker
 * places risk with insurers; it is not an insurer and not a bank.
 */
const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
const use = (id: string): void => setTenantConfig(config(id));
const at = (search: string): void => history.replaceState(null, "",
  `/${search}`);
const start = (): DemoState => ({ ...INITIAL });

beforeEach(() => { sessionStorage.clear(); restartPersistence(); at(""); });
afterEach(() => { setTenantConfig(null); at(""); });

describe("the switch: the address names the company", () => {
  it("?tenant=sahra is the broker company", () => {
    expect(tenantIdOf("?tenant=sahra")).toBe("sahra");
    expect(PACKS["sahra"]).toBeDefined();
  });

  it("the bank stays the default, for no or an unknown company", () => {
    expect(tenantIdOf("")).toBe("zarqan");
    expect(tenantIdOf("?tenant=nobody")).toBe("zarqan");
    expect(tenantIdOf("?tenant=najma")).toBe("najma");
    expect(tenantIdOf("?tenant=mirsal")).toBe("mirsal");
    expect(tenantIdOf("?tenant=elnilein")).toBe("elnilein");
  });

  it("the broker keeps its own story, apart from the bank's", () => {
    at("?tenant=sahra");
    const broker = storyKey(start());
    at("");
    const bank = storyKey(start());
    expect(broker).toContain(":sahra:");
    expect(broker).not.toBe(bank);
  });
});

describe("the sector answers", () => {
  it("the broker says its own words and its own name", () => {
    use("sahra");
    expect(theEmployer()).toBe("the broker");
    expect(TheEmployer()).toBe("The broker");
    expect(words().site).toBe("office");
    expect(config("sahra").identity.name)
      .toBe("Sahra Demo Insurance Brokers");
  });

  it("no authority is named for a broker; the bank still has one", () => {
    use("sahra");
    expect(regulator()).toBe("the regulator");
    expect(regulatorIn("ar")).toBe("الجهة المنظِّمة");
    for (const id of ["zarqan", "najma"]) {
      use(id);
      expect([id, regulator()]).toEqual([id, "the Central Bank"]);
      expect([id, regulatorIn("ar")]).toEqual([id, "المصرف المركزي"]);
    }
    use("mirsal");
    expect(regulator()).toBe("the regulator");
  });

  it("the broker keeps books like a company; the bank keeps a " +
    "sub-ledger", () => {
    use("sahra");
    expect(modeOf()).toBe("B");
    for (const id of ["zarqan", "najma", "elnilein"]) {
      use(id);
      expect([id, modeOf()]).toEqual([id, "S"]);
    }
    use("mirsal");
    expect(modeOf()).toBe("B");
  });

  it("the workforce follows the sector", () => {
    expect(workforceOf(config("sahra"))).toBe("broker");
    expect(workforceOf(config("najma"))).toBe("insurer");
    expect(workforceOf(config("mirsal"))).toBe("construction");
    expect(workforceOf(config("zarqan"))).toBe("default");
    use("sahra");
    expect(activeWorkforce().seed.id).toBe("broker");
    expect(activeWorkforce().identity.name)
      .toBe("Sahra Demo Insurance Brokers");
  });

  it("the governance binder reads a broker as unconfirmed, not a bank",
    () => {
      expect(sectorOfAddress("?tenant=sahra")).toBe("broker");
      expect(sectorOfAddress("?tenant=sahra&sector=sme")).toBe("sme");
      expect(sectorOfAddress("")).toBe("bank");
      expect(sectorOfAddress("?tenant=najma")).toBe("bank");
      expect(sectorOfAddress("?tenant=mirsal")).toBe("bank");
    });
});

describe("module defaults per company", () => {
  const modules = ["commissions", "regulated-roles", "sales-commission",
    "labour"] as const;
  const on = (id: string): string[] => {
    use(id);
    return modules.filter((m) => enabled(m));
  };

  it("the broker has the commission and role registers only", () => {
    expect(on("sahra")).toEqual(["commissions", "regulated-roles"]);
  });

  it("the bank, insurer and small company have what they had", () => {
    expect(on("zarqan")).toEqual(["sales-commission"]);
    expect(on("elnilein")).toEqual(["sales-commission"]);
    expect(on("najma")).toEqual(["commissions", "regulated-roles"]);
    expect(on("mirsal")).toEqual(["labour"]);
  });
});
