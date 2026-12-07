import { afterEach, describe, expect, it } from "vitest";
import { activateWorkforce } from "@payroll/demo-data/workforce";
import { createT } from "../../src/i18n/t";
import { AREAS as SHIFT_AREAS } from "../../src/nav/areas/shifts";
import { GROUPS } from "../../src/nav/groups";
import { categoryWord, sayIn } from "../../src/engage/words";
import { KUDOS, kudosFor } from "../../src/engage/seed-kudos";

/**
 * Broker edition, B2: the people-side words that said branch and
 * customer read as a broker's while the broker workforce is active,
 * and the bank's text is unchanged.
 */
const WHO = { name: "Sahra Demo Insurance Brokers",
  nameAr: "x", emirate: "Dubai" };
const area = (id: string) => SHIFT_AREAS.find((a) => a.id === id)!;
const group = () => GROUPS.find((g) => g.section === "pay" &&
  g.id === "service")!;
const msg = (id: string, list = KUDOS) =>
  list.find((k) => k.id === id)!.message;

afterEach(() => { activateWorkforce("default"); });

describe("B2 labels and fields", () => {
  it("the bank keeps Branch, Shifts and branches, Branch pay", () => {
    const t = createT("en");
    expect(t("people.colBranch")).toBe("Branch");
    expect(t("people.wsBranch")).toBe("Branch");
    expect(t("me.branch")).toBe("Branch");
    expect(area("ops.shifts").label.en).toBe("Shifts and branches");
    expect(area("pay.branches").label.en).toBe("Branch pay");
    expect(area("reports.branches").label.en).toBe("Branch reports");
    expect(group().label.en).toBe("Customer service");
  });

  it("the broker says office and client service", () => {
    activateWorkforce("broker", WHO);
    const t = createT("en");
    expect(t("people.colBranch")).toBe("Office");
    expect(t("people.wsBranch")).toBe("Office");
    expect(t("me.branch")).toBe("Office");
    expect(area("ops.shifts").label.en).toBe("Shifts and offices");
    expect(area("pay.branches").label.en).toBe("Office pay");
    expect(area("reports.branches").label.en).toBe("Office reports");
    expect(group().label.en).toBe("Client service");
  });

  it("Arabic stays the bank's for every company (parked)", () => {
    activateWorkforce("broker", WHO);
    expect(area("pay.branches").label.ar).toBe("رواتب الفروع");
  });
});

describe("B2 recognition wall", () => {
  it("the bank keeps Customer care and the card post", () => {
    expect(sayIn("en")("cat.customer-care")).toBe("Customer care");
    expect(categoryWord("customer-care")).toBe("Customer care");
    expect(msg("kd-03", kudosFor())).toBe("Maria stayed with a worried " +
      "customer until the card was sorted.");
    expect(kudosFor()).toEqual(KUDOS);
  });

  it("the broker says client service and a claim sorted", () => {
    activateWorkforce("broker", WHO);
    expect(sayIn("en")("cat.customer-care")).toBe("Client service");
    expect(categoryWord("customer-care")).toBe("Client service");
    expect(msg("kd-03", kudosFor())).toBe("Maria stayed with a worried " +
      "client until the claim was sorted.");
    // Other posts and Arabic are unchanged.
    expect(msg("kd-02", kudosFor())).toBe(msg("kd-02"));
    expect(sayIn("ar")("cat.customer-care")).toBe("رعاية العملاء");
    // The shipped list itself is never edited.
    expect(msg("kd-03")).toMatch(/customer until the card/);
  });
});
