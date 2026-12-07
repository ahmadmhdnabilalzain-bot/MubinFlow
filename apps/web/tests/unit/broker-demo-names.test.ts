import { afterEach, describe, expect, it } from "vitest";
import { activateWorkforce } from "@payroll/demo-data/workforce";
import { BROKER_SUPPLIER_NAMES, supplierName }
  from "../../src/payables/names-broker";
import { SEED_SUPPLIERS } from "../../src/payables/seed";
import { SEED_ASSETS } from "../../src/assets/seed";
import { SEED_CUSTOMERS } from "../../src/sales/seed";
import { demoFile, demoFileNew } from "../../src/books/einvoice/samples";

/**
 * Broker edition (LK5): every company or supplier the broker company's
 * ledgers show carries "Demo", and the bank's names are untouched.
 */
const WHO = { name: "Sahra Demo Insurance Brokers",
  nameAr: "سحرة لوساطة التأمين التجريبية", emirate: "Dubai" };
const DEMO = /\bDemo\b/;

afterEach(() => { activateWorkforce("default"); });

describe("broker suppliers and clients carry Demo", () => {
  it("the broker's suppliers, assets and ledger clients all say Demo", () => {
    activateWorkforce("broker", WHO);
    const names = [
      ...SEED_SUPPLIERS.map((s) => s.name),
      ...SEED_ASSETS.map((a) => a.supplier),
      ...SEED_CUSTOMERS.map((c) => c.name),
    ];
    expect(names.length).toBeGreaterThan(10);
    expect(names.filter((n) => !DEMO.test(n))).toEqual([]);
  });

  it("every name in the map carries Demo and keeps its words", () => {
    for (const [bank, broker] of Object.entries(BROKER_SUPPLIER_NAMES)) {
      expect(broker).toMatch(DEMO);
      expect(broker.replace(" Demo", "")).toBe(bank);
    }
  });

  it("the e-invoice sample files name a Demo supplier for the broker", () => {
    activateWorkforce("broker", WHO);
    expect(demoFile()).toContain("Gulf Peak Demo Technology Trading LLC");
    expect(demoFileNew()).toContain("Oasis Demo Print Works LLC");
  });

  it("the bank keeps its own names", () => {
    expect(SEED_SUPPLIERS.map((s) => s.name)).toContain(
      "Cloudline Software FZ-LLC");
    expect(SEED_CUSTOMERS.map((c) => c.name)).toContain(
      "Al Manara Logistics LLC");
    expect(supplierName("Tamkeen Training Institute"))
      .toBe("Tamkeen Training Institute");
    expect(demoFile()).toContain("Gulf Peak Technology Trading LLC");
  });
});
