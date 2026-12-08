import { afterEach, describe, expect, it } from "vitest";
import { buildDemoCompany, DEMO_BANK } from "../src/company";
import { DEMO_LABELS_EN } from "../src/labels-en";
import { GRADE_BASIC, STAFF } from "../src/roster-data";
import {
  activateWorkforce,
  deptLabel,
  emailDomainOf,
  jobLabel,
  numberPrefixOf,
  placeShort,
  WORKFORCE_IDS,
  type WorkforceIdentity,
} from "../src/workforce";
import { INSURER } from "../src/workforce-insurer";
import { BROKER } from "../src/workforce-broker";

/**
 * The broker workforce (broker edition, F0a): the bank's 31 seats slot
 * for slot (so every planted case lands on the same seat), with a
 * broker's own people, departments and job words.
 */
const WHO: WorkforceIdentity = { name: "Sahra Demo Insurance Brokers",
  nameAr: "س", emirate: "Dubai", hq: "Head office" };
const BANK_WORD = new RegExp("\\bbank(ing)?\\b|Teller|Khalidiya|Al Ain|" +
  "Branch manager|\\bbranch(es)?\\b|Zarqan|underwrit|actuar", "i");

afterEach(() => { activateWorkforce("default"); });

describe("the broker workforce", () => {
  it("is a registered workforce", () => {
    expect(WORKFORCE_IDS).toContain("broker");
    expect(BROKER.staff).toHaveLength(31);
  });

  it("is a company of its own: name, emirate, domain, numbers", () => {
    activateWorkforce("broker", WHO);
    const c = buildDemoCompany();
    expect(c.company.name).toBe(WHO.name);
    expect(c.company.emirate).toBe("Dubai");
    expect(c.company.id).not.toBe(DEMO_BANK.id);
    expect(c.company.id).not.toBe(INSURER.companyId);
    const prefix = numberPrefixOf(WHO.name);
    for (const e of c.employees) {
      expect(e.number.startsWith(`${prefix}-`)).toBe(true);
      expect(e.email.endsWith(`@${emailDomainOf(WHO.name)}`)).toBe(true);
    }
  });

  it("has its own people on the bank's seats, slot for slot", () => {
    const bank = buildDemoCompany();
    activateWorkforce("broker", WHO);
    const c = buildDemoCompany();
    expect(c.employees.map((e) => e.id)).toEqual(bank.employees
      .map((e) => e.id));
    const bankNames = new Set(STAFF.map((p) => p.name));
    const insurerNames = new Set(INSURER.staff.map((p) => p.name));
    c.employees.forEach((e, i) => {
      const was = bank.employees[i]!;
      expect(bankNames.has(e.fullName)).toBe(false);
      expect(insurerNames.has(e.fullName)).toBe(false);
      expect([e.jobKey, e.departmentId, e.location, e.grade, e.cases,
        e.nationality]).toEqual([was.jobKey, was.departmentId,
        was.location, was.grade, was.cases, was.nationality]);
    });
    expect(new Set(c.employees.map((e) => e.fullName)).size).toBe(31);
  });

  it("writes no Arabic name", () => {
    for (const p of BROKER.staff) expect(p.nameAr).toBeNull();
  });

  it("uses broker titles and departments, none of the bank's", () => {
    activateWorkforce("broker", WHO);
    expect(jobLabel("general-manager")).toBe("Principal broker");
    // One sales team manager (Vikram Menon, operations-manager, FX6):
    // the two branch managers read "Office manager".
    expect(jobLabel("branch-manager")).toBe("Office manager");
    expect(jobLabel("operations-manager")).toBe("Sales team manager");
    expect(jobLabel("teller")).toBe("Motor producer");
    expect(jobLabel("relationship-officer"))
      .toBe("Medical account handler");
    expect(jobLabel("credit-analyst")).toBe("Claims officer");
    expect(deptLabel("retail")).toBe("Motor sales");
    expect(deptLabel("corp")).toBe("Medical accounts");
    expect(deptLabel("credit")).toBe("Claims");
    expect(placeShort("br-khalidiya")).toBe("Abu Dhabi office");
    for (const [k, v] of Object.entries(DEMO_LABELS_EN)) {
      if (/^(dept|job|location)\./.test(k)) {
        expect([k, BANK_WORD.test(v)]).toEqual([k, false]);
      }
    }
  });

  it("switching away restores the bank's words and grade table", () => {
    const before = JSON.stringify(DEMO_LABELS_EN);
    activateWorkforce("broker", WHO);
    expect(JSON.stringify(DEMO_LABELS_EN)).not.toBe(before);
    expect(GRADE_BASIC[1]).toBe(450000n);
    activateWorkforce("default");
    expect(JSON.stringify(DEMO_LABELS_EN)).toBe(before);
    expect(GRADE_BASIC[1]).toBe(450000n);
  });

  it("pays inside its own grade table", () => {
    activateWorkforce("broker", WHO);
    const c = buildDemoCompany();
    for (const e of c.employees) {
      expect(e.basicMonthly >= GRADE_BASIC[e.grade]!).toBe(true);
    }
  });
});
