/**
 * DB7: office and operations wording. Under the broker the desk, shift,
 * pattern, uniform, IT and sample-request words say office, not branch
 * or counter; under the bank every one of them reads as it always did.
 */
import { afterEach, describe, expect, it } from "vitest";
import { PATTERNS, SHIFTS } from "../src/shifts-core";
import {
  COVERAGE_RULES, ROLE_WORD, SEED_LOANS, SEED_OPEN,
} from "../src/shifts-seed";
import { shifts } from "../src/time";
import { OPS_ITEM_TYPES } from "../src/intel-ops";
import { IT_TARGETS, itOptions } from "../src/wpg-it";
import { officeWords } from "../src/office-words";
import { activateWorkforce, type WorkforceIdentity } from "../src/workforce";

const who: WorkforceIdentity = { name: "Sahra Demo Insurance Brokers",
  nameAr: "x", emirate: "Dubai" };

const pattern = (id: string) => PATTERNS.find((p) => p.id === id)!;
const rule = (id: string) => COVERAGE_RULES.find((r) => r.id === id)!;

describe("office words", () => {
  afterEach(() => { activateWorkforce("default"); });

  it("the bank says branch and branches", () => {
    activateWorkforce("bank", who);
    expect(officeWords()).toEqual({ office: "branch", offices: "branches",
      Office: "Branch", Offices: "Branches", a: "a" });
  });

  it("the broker says office and offices, with an article", () => {
    activateWorkforce("broker", who);
    expect(officeWords()).toEqual({ office: "office", offices: "offices",
      Office: "Office", Offices: "Offices", a: "an" });
  });
});

describe("shifts and desk wording", () => {
  afterEach(() => { activateWorkforce("default"); });

  it("the bank keeps its counter, desk and payments wording", () => {
    activateWorkforce("bank", who);
    expect(SHIFTS.find((s) => s.id === "S-SAT")!.label)
      .toBe("Saturday counter");
    expect(pattern("P-ROT3").name).toBe("Branch rotation, 3 weeks");
    expect(pattern("P-PAYLATE").name).toBe("Payments cut-off, 2 weeks");
    expect(pattern("P-SPLIT").name).toBe("Split counter");
    expect(rule("kha-teller-480").label).toBe("Counter, opening");
    expect(rule("hq-payments-480").label).toBe("Payments desk, morning");
    expect(ROLE_WORD.service).toBe("Customer service");
    expect(ROLE_WORD.payments).toBe("Payments desk");
    expect(SEED_OPEN[0]!.reason).toBe("Saturday morning counter for " +
      "salary-day queues");
    expect(SEED_OPEN[2]!.reason).toBe("Month-end payments cut-off");
    expect(SEED_LOANS[0]!.note).toBe("Covered the counter while a " +
      "teller was on a course.");
    expect(shifts()[1]!.label).toBe("Branch day");
  });

  it("the broker says front desk, premium desk and office", () => {
    activateWorkforce("broker", who);
    expect(SHIFTS.find((s) => s.id === "S-SAT")!.label)
      .toBe("Saturday desk");
    expect(pattern("P-ROT3").name).toBe("Office rotation, 3 weeks");
    expect(pattern("P-PAYLATE").name).toBe("Premium cut-off, 2 weeks");
    expect(pattern("P-PAYLATE").note).toBe("Thursday late every other " +
      "week for the premium cut-off.");
    expect(pattern("P-SPLIT").name).toBe("Split desk");
    expect(rule("kha-teller-480").label).toBe("Front desk, opening");
    expect(rule("kha-teller-660").label).toBe("Front desk, busy hours");
    expect(rule("hq-payments-480").label).toBe("Premium desk, morning");
    expect(rule("kha-service-480").label).toBe("Client service");
    expect(ROLE_WORD.service).toBe("Client service");
    expect(ROLE_WORD.payments).toBe("Premium desk");
    expect(SEED_OPEN[0]!.reason).toBe("Saturday morning desk for the " +
      "renewal rush");
    expect(SEED_OPEN[2]!.reason).toBe("Month-end premium cut-off");
    expect(SEED_LOANS[0]!.note).toBe("Covered the front desk while a " +
      "motor producer was on a course.");
    expect(shifts()[1]!.label).toBe("Office day");
  });

  it("no broker shift or rule label keeps a bank counter word", () => {
    activateWorkforce("broker", who);
    const words = [
      ...SHIFTS.map((s) => s.label), ...PATTERNS.map((p) => p.name),
      ...COVERAGE_RULES.map((r) => r.label), ...shifts().map((s) => s.label),
    ].join(" | ");
    expect(words).not.toMatch(/counter|branch|payments desk|customer/i);
  });
});

describe("uniform and IT wording", () => {
  afterEach(() => { activateWorkforce("default"); });

  it("the bank keeps the branch uniform and IT targets", () => {
    activateWorkforce("bank", who);
    expect(OPS_ITEM_TYPES.find((t) => t.id === "ty-blazer")!.name)
      .toBe("Branch blazer");
    expect(IT_TARGETS()).toContain("Payments desk");
    expect(IT_TARGETS()).toContain("Core banking (read only)");
    expect(itOptions("reason", "it-equipment")).toContain(
      "Working from the branch");
  });

  it("the broker has office uniforms and office IT targets", () => {
    activateWorkforce("broker", who);
    expect(OPS_ITEM_TYPES.find((t) => t.id === "ty-blazer")!.name)
      .toBe("Office blazer");
    expect(OPS_ITEM_TYPES.find((t) => t.id === "ty-scarf")!.name)
      .toBe("Office scarf or tie");
    expect(IT_TARGETS()).toContain("Premium desk");
    expect(IT_TARGETS()).toContain("Shared folder: Office forms");
    expect(IT_TARGETS()).toContain("Placement workflow");
    expect(IT_TARGETS()).not.toContain("Payments desk");
    expect(itOptions("reason", "it-equipment")).toContain(
      "Working from the office");
  });
});
