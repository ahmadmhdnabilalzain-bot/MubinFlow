import { afterEach, describe, expect, it } from "vitest";
import { activateWorkforce } from "@payroll/demo-data/workforce";
import { ALL_AREAS } from "../../src/nav/areas";
import { placeArea } from "../../src/nav/broker-places";
import { ACCOUNTS } from "../../src/ledger/accounts";
import { sayIn } from "../../src/sales/words";
import { clientWords } from "../../src/tenant/clientword";
import { setTenantConfig } from "../../src/tenant/tenant";
import { PACKS, resolvePack } from "@payroll/tenant";

/**
 * B3: a broker says "client", the bank keeps "customer". The shared
 * Sales and Ledger screens are written once with the bank's word; the
 * trade term lever rewrites the English as it is read.
 */
const WHO = { name: "Sahra Demo Insurance Brokers",
  nameAr: "سحرة لوساطة التأمين التجريبية", emirate: "Dubai" };
const useTenant = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config);
};
const salesArea = (id: string) => ALL_AREAS.find((a) => a.id === id)!;
const SEEN = ["sales.customers", "sales.receipts", "sales.aging",
  "sales.quotes"];

afterEach(() => { activateWorkforce("default"); setTenantConfig(null); });

describe("broker reads client", () => {
  const broker = (): void => {
    useTenant("sahra"); activateWorkforce("broker", WHO);
  };

  it("sales headings and buttons", () => {
    broker();
    const say = sayIn("en");
    expect(say("cus.title")).toBe("Invoiced clients");
    expect(say("cus.add")).toBe("Add a client");
    expect(say("rc.title")).toBe("Client receipts");
    expect(say("ag.figure")).toBe("Owed by clients");
    expect(say("qt.noteLabel")).toBe("The client's answer, in a few words");
    expect(say("ag.customer")).toBe("Client");
  });

  it("no sales English still says customer", () => {
    broker();
    const say = sayIn("en");
    for (const k of ["tab.customers", "ov.intro", "cus.errName",
      "doc.customer", "pdf.customerTrn", "ex.balTitle"] as const) {
      expect(say(k)).not.toMatch(/customer/i);
    }
  });

  it("ledger note", () => {
    broker();
    const a = ACCOUNTS.find((x) => x.code === "1310")!;
    expect(clientWords(a.note)).toBe(
      "Sales invoices not yet paid by the client.");
  });

  it("menu labels, blurbs and search words", () => {
    broker();
    const labels = SEEN.map((id) => placeArea(salesArea(id)));
    const all = JSON.stringify(labels.map((a) =>
      [a.label.en, a.blurb]));
    expect(all).not.toMatch(/customer/i);
    const cust = placeArea(salesArea("sales.customers"));
    expect(cust.label.en).toBe("Invoiced clients");
    expect(cust.keywords).toMatch(/\bclients?\b/);
    expect(cust.keywords).toMatch(/\bcustomers?\b/);
    expect(placeArea(salesArea("sales.receipts")).label.en)
      .toBe("Client receipts");
  });
});

describe("bank keeps customer", () => {
  it("sales words are unchanged", () => {
    useTenant("zarqan");
    const say = sayIn("en");
    expect(say("cus.title")).toBe("Customers");
    expect(say("cus.add")).toBe("Add a customer");
    expect(say("rc.title")).toBe("Customer receipts");
    expect(say("ag.figure")).toBe("Owed by customers");
    expect(say("qt.noteLabel")).toBe("The customer's answer, in a few words");
  });

  it("ledger note and menu are the same objects and text", () => {
    useTenant("zarqan");
    const a = ACCOUNTS.find((x) => x.code === "1310")!;
    expect(clientWords(a.note)).toBe(a.note);
    expect(a.note).toBe("Sales invoices not yet paid by the customer.");
    for (const id of SEEN) {
      expect(placeArea(salesArea(id))).toBe(salesArea(id));
    }
    expect(salesArea("sales.customers").label.en).toBe("Customers");
  });
});
