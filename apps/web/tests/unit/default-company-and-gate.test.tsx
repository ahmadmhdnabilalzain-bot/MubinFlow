import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { enabled as enabledIn } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { registry } from "../../src/kernel/registry";
import { PROFILE_DEFAULTS } from "../../src/intel/workforce/types";
import { defaultFlags, initialSettings, MODULES }
  from "../../src/intel/people/modules";
import { APP_DEFAULT_TENANT, setDefaultTenant, setTenantConfig, tenantIdOf }
  from "../../src/tenant/tenant";

/**
 * F0c: the insurance broker is the company a page opens when it names
 * none; the bank stays reachable by `?tenant=zarqan`. The unit setup
 * (tests/helpers/pin-default-company.ts) pins the bank for every other
 * test; this file lifts the pin to prove the real default. Also: which
 * sector each bank-only or broker-only module is on for, and the
 * broker's starting HR profile.
 */
const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};

afterEach(() => { setDefaultTenant("zarqan"); setTenantConfig(null); });

describe("the default company of the app", () => {
  it("is the insurance broker when the address names none", () => {
    setDefaultTenant(null);
    expect(APP_DEFAULT_TENANT).toBe("sahra");
    expect(tenantIdOf("")).toBe("sahra");
    expect(tenantIdOf("?tenant=nobody")).toBe("sahra");
    expect(tenantIdOf("?on=crm")).toBe("sahra");
  });

  it("keeps every named company, the bank by its own link", () => {
    setDefaultTenant(null);
    for (const id of ["zarqan", "najma", "sahra", "mirsal", "elnilein"]) {
      expect(tenantIdOf(`?tenant=${id}`)).toBe(id);
    }
  });

  it("is pinned to the bank for the existing suite", () => {
    expect(tenantIdOf("")).toBe("zarqan");
  });
});

describe("the sector gate: one reader, `sectors` against the sector", () => {
  const on = (id: string, pack: string): boolean =>
    enabledIn(config(pack), id, registry().modules);
  const BANKS = ["zarqan"], BROKER = ["sahra"];

  it("a module marked broker only is off for the bank and on for " +
    "the broker", () => {
    for (const p of BANKS) expect(on("broker-comms", p)).toBe(false);
    for (const p of BROKER) expect(on("broker-comms", p)).toBe(true);
  });

  it("bank-side modules are off for the broker and on for the bank",
    () => {
      for (const id of ["sales-commission", "bankchan", "payhist-banks"]) {
        expect(on(id, "zarqan"), `${id} on for the bank`).toBe(true);
        expect(on(id, "sahra"), `${id} off for the broker`).toBe(false);
      }
    });

  it("the direct bank payment status stays off for the broker", () => {
    expect(on("bank-status", "sahra")).toBe(false);
  });

  it("the insurer and SME demos keep the bank channel and bank records",
    () => {
      for (const id of ["bankchan", "payhist-banks"]) {
        expect(on(id, "najma"), id).toBe(true);
      }
    });
});

describe("the broker's HR starting profile", () => {
  it("has no sector target and no Central Bank exit steps", () => {
    const b = PROFILE_DEFAULTS.broker;
    expect(b.sectorProfile).toBe("broker");
    expect(b.targetBps).toBeNull();
    expect(b.targetSource).toBe("");
    expect(b.regime).toBe("MOHRE_50");
    expect(b.regulatedRolesOn).toBe(false);
  });

  it("leaves the bank's profile as it was", () => {
    expect(PROFILE_DEFAULTS.bank.targetBps).toBe(4500);
    expect(PROFILE_DEFAULTS.bank.regime).toBe("CBUAE_SECTOR");
    expect(PROFILE_DEFAULTS.bank.regulatedRolesOn).toBe(true);
  });

  it("switches the fit and proper exit steps off, and only those", () => {
    const broker = defaultFlags("broker");
    expect(broker["exit.regulated"]).toBe(false);
    for (const m of MODULES.filter((x) => x.id !== "exit.regulated")) {
      expect(broker[m.id], m.id).toBe(m.defaults.sme);
    }
    expect(defaultFlags("bank")["exit.regulated"]).toBe(true);
    expect(defaultFlags("demo")["exit.regulated"]).toBe(true);
  });

  it("the people settings open on the company's own profile", () => {
    expect(initialSettings().profile).toBe("demo");
    expect(initialSettings().flags["exit.regulated"]).toBe(true);
    setTenantConfig(config("sahra"));
    const s = initialSettings();
    expect(s.profile).toBe("broker");
    expect(s.flags["exit.regulated"]).toBe(false);
    expect(s.flags["exit.knowledge"]).toBe(true);
  });
});
