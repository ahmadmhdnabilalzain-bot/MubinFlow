import { afterEach, describe, expect, it } from "vitest";
import { buildDemoCompany } from "../src/company";
import { erpPage } from "../src/wpe-erp";
import { expiryFeed } from "../src/wpe-expiry";
import { activateWorkforce, type WorkforceIdentity } from "../src/workforce";

/**
 * Broker edition, DB8: the broker's own papers in the expiry list and
 * its own accounts on the general ledger page. The bank's feed and
 * pages are exactly what they were: the extra rows exist only while
 * the broker workforce is active.
 */
const WHO: WorkforceIdentity = { name: "Sahra Demo Insurance Brokers",
  nameAr: "س", emirate: "Dubai", hq: "Head office" };

afterEach(() => { activateWorkforce("default"); });

describe("the expiry list", () => {
  it("has no broker paper for the bank", () => {
    const feed = expiryFeed(buildDemoCompany());
    expect(feed.some((r) => /^lic-00[45]$/.test(r.id))).toBe(false);
  });

  it("holds the broker's licence and indemnity cover", () => {
    activateWorkforce("broker", WHO);
    const feed = expiryFeed(buildDemoCompany());
    const rows = feed.filter((r) => /^lic-00[45]$/.test(r.id));
    expect(rows.map((r) => r.display.kind).sort()).toEqual(
      ["Broker licence", "Professional indemnity cover"]);
    expect(rows.every((r) => r.employeeId === null)).toBe(true);
    expect(rows.every((r) => r.holderName === WHO.name)).toBe(true);
    // Both fall within 90 days, so they need action; none says who
    // issues them or what any authority requires.
    expect(rows.every((r) => r.bucket !== "later")).toBe(true);
    expect(JSON.stringify(rows)).not.toMatch(/authority|complian|fine/i);
  });
});

describe("the general ledger page", () => {
  const labels = (): string[] => erpPage(buildDemoCompany(), "gl")
    .groups.flatMap((g) => g.items.map((i) => i.label));

  it("is unchanged for the bank", () => {
    expect(labels()).not.toContain("Premium trust account");
  });

  it("names the premium and commission accounts for the broker", () => {
    activateWorkforce("broker", WHO);
    expect(labels()).toContain("Premium trust account");
    expect(labels()).toContain("Commission receivable");
    const keys = erpPage(buildDemoCompany(), "gl").groups
      .flatMap((g) => g.items.map((i) => i.key));
    expect(new Set(keys).size).toBe(keys.length);
  });
});
