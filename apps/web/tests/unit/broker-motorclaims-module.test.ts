import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import {
  newCase, setRequest, started,
} from "../../src/broker-motorclaims/flow";
import {
  BROKERMC_INITIAL, reduceBrokerMc,
} from "../../src/broker-motorclaims/state";
import { registry } from "../../src/kernel/registry";
import { enabled } from "../../src/tenant/modules";
import { setTenantConfig } from "../../src/tenant/tenant";

const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
afterEach(() => setTenantConfig(null));

describe("module gate", () => {
  it("is on for the broker company only", () => {
    const on: Record<string, boolean> = {};
    for (const id of ["sahra", "zarqan", "najma", "mirsal", "elnilein"]) {
      setTenantConfig(config(id));
      on[id] = enabled("broker-motorclaims");
    }
    expect(on).toEqual({ sahra: true, zarqan: false, najma: false,
      mirsal: false, elnilein: false });
  });

  it("registers its section, areas and one slice", () => {
    const r = registry();
    expect(r.sections()).toContain("broker-motorclaims");
    expect(r.ownerOf("area", "broker-motorclaims.list"))
      .toBe("broker-motorclaims");
    expect(r.slices().reducers.get("brokermc-step")?.id).toBe("brokermc");
  });
});

describe("the slice", () => {
  it("stores the step's record and counts new claims", () => {
    const c = newCase("mc-1", "MC-0001", "pol");
    const a = started(c);
    let s = reduceBrokerMc(BROKERMC_INITIAL, { type: "brokermc-step",
      step: a.step, next: a.next, what: a.what });
    expect(s.brokerMc.nextNo).toBe(2);
    const b = setRequest(c, "repair");
    s = reduceBrokerMc(s, { type: "brokermc-step", step: b.step,
      next: b.next, what: b.what });
    expect(s.brokerMc.nextNo).toBe(2);
    expect(s.brokerMc.cases["mc-1"]?.request).toBe("repair");
  });
});
