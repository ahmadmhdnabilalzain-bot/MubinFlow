import { PACKS, resolvePack } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import type { DemoData } from "../../src/demo/data/types";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { setTenantConfig } from "../../src/tenant/tenant";
import { waiting } from "../../src/broker-renewals/work";
import { clientHref, renewQuoteHref } from "../../src/broker-renewals/routes";

/** Only the seat matters to the selector the bell and To-do share. */
const as = (role: string): DemoState => ({ role }) as unknown as DemoState;
const d = {} as DemoData;

// OB2 (the owner's own-book rule): the producer seat is a salesperson,
// so its renewal work is read through a real seat and its own book.
const real = buildDemoData();
const seller: DemoState = { ...INITIAL, role: "employee", seatGrants: [],
  meId: null };
beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error("sahra pack");
  setTenantConfig(r.config);
});
afterEach(() => setTenantConfig(null));

describe("broker renewals: bell and To-do work", () => {
  it("the producer has renewal work, never the 46 to 90 day band", () => {
    const rows = waiting(real, seller);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.group !== "later")).toBe(true);
  });

  it("other seats get none (gm, manager, back office, hr, it)", () => {
    for (const role of ["gm", "manager", "finance_officer", "accountant",
      "hr", "it"]) {
      expect([role, waiting(d, as(role)).length]).toEqual([role, 0]);
    }
  });

  it("the same day gives the same rows, with unique policy ids", () => {
    const a = waiting(real, seller).map((r) => r.policyId);
    const b = waiting(real, seller).map((r) => r.policyId);
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(a.length);
  });
});

describe("broker renewals: links", () => {
  it("open the client and start a renewal quotation", () => {
    expect(clientHref("C-1")).toBe("#/broker/clients/C-1");
    expect(renewQuoteHref("P 1")).toBe("#/broker/quotes/new?renew=P%201");
  });
});
