import { describe, expect, it } from "vitest";
import { ownerLine } from "../../src/crm/pipe-util";
import type { Crm } from "../../src/crm/useCrm";

/** A stand-in for the CRM hook: only what ownerLine reads. */
const crm = (names: Record<string, string>): Crm => ({
  w: { companies: Object.entries(names).map(([id, name]) => ({ id, name })) },
  say: (k: string, v?: { name: string }) =>
    `${k}|${v?.name ?? ""}`,
}) as unknown as Crm;

describe("pipeline card owner line", () => {
  const c = crm({ p1: "Tariq Haddad", c1: "Olive Demo Trading Co" });
  it("says Client for a person in the broker company", () => {
    expect(ownerLine(c, "p1", true)).toBe("pipe.client|Tariq Haddad");
  });
  it("keeps Company for a company, broker or not", () => {
    expect(ownerLine(c, "c1", true)).toBe("pipe.company|Olive Demo Trading Co");
    expect(ownerLine(c, "p1", false)).toBe("pipe.company|Tariq Haddad");
  });
  it("says no company when there is none", () => {
    expect(ownerLine(c, null, true)).toBe("pipe.noCompany|");
  });
});
