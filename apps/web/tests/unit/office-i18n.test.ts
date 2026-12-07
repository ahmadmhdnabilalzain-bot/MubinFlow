/**
 * DB7: the shifts wording names the place of work through the active
 * workforce. The bank reads "branch" (and its Arabic word) exactly as
 * before; the broker reads "office" (and "مكتب").
 */
import { afterEach, describe, expect, it } from "vitest";
import {
  activateWorkforce, type WorkforceIdentity,
} from "@payroll/demo-data/workforce";
import { createT } from "../../src/i18n/t";

const who: WorkforceIdentity = { name: "Sahra Demo Insurance Brokers",
  nameAr: "x", emirate: "Dubai" };

describe("shifts catalogue: place-of-work words", () => {
  afterEach(() => { activateWorkforce("default"); });

  it("the bank reads branch, as before", () => {
    activateWorkforce("bank", who);
    const t = createT("en");
    expect(t("swShifts.bpRunHead")).toBe("Pay run by branch");
    expect(t("swShifts.osNoneBranch")).toBe("None for this branch.");
    expect(t("swShifts.sgModeSame")).toBe("Same branch");
    expect(t("swShifts.sgModeLoan")).toBe("A loan from another branch");
  });

  it("the broker reads office, with the article that fits", () => {
    activateWorkforce("broker", who);
    const t = createT("en");
    expect(t("swShifts.bpRunHead")).toBe("Pay run by office");
    expect(t("swShifts.osNoneBranch")).toBe("None for this office.");
    expect(t("swShifts.sgModeSame")).toBe("Same office");
    expect(t("swShifts.sgModeLoan")).toBe("A loan from another office");
    expect(t("swShifts.ppLoansCaption")).toBe(
      "Labour cost by office, October, with loans split by days");
  });

  it("the Arabic bank word is unchanged; the broker's is the office word",
    () => {
      activateWorkforce("bank", who);
      expect(createT("ar")("swShifts.bpRunHead"))
        .toBe("دورة الرواتب بحسب الفرع");
      activateWorkforce("broker", who);
      expect(createT("ar")("swShifts.bpRunHead"))
        .toBe("دورة الرواتب بحسب المكتب");
    });
});
