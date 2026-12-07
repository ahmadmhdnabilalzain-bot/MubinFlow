import { describe, expect, it } from "vitest";
import type { DemoData } from "../../src/demo/data/types";
import type { DemoState } from "../../src/demo/state";
import { waiting } from "../../src/broker-renewals/work";
import { clientHref, renewQuoteHref } from "../../src/broker-renewals/routes";

/** Only the seat matters to the selector the bell and To-do share. */
const as = (role: string): DemoState => ({ role }) as unknown as DemoState;
const d = {} as DemoData;

describe("broker renewals: bell and To-do work", () => {
  it("the producer has renewal work, never the 46 to 90 day band", () => {
    const rows = waiting(d, as("employee"));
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
    const a = waiting(d, as("employee")).map((r) => r.policyId);
    const b = waiting(d, as("employee")).map((r) => r.policyId);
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
