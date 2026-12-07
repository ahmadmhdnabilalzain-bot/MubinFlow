import { afterEach, describe, expect, it } from "vitest";
import { buildDemoCompany } from "../src/company";
import { registeredContent, registeredKeys } from "../src/content-registry";
import { hiringWord } from "../src/hiring-words";
import { movesDataOf } from "../src/wp3";
import {
  criteriaTemplate,
  hiringBudget,
  jobDescriptionTemplate,
} from "../src/wpe-hiring";
import { activateWorkforce, type WorkforceIdentity } from "../src/workforce";

/**
 * Broker hiring wording (DB3). The bank's text is unchanged; with the
 * broker active, the bank's hiring words are gone and the broker's are
 * in their place. Checked on real builder output, not only the tables.
 */
const WHO: WorkforceIdentity = { name: "Sahra Demo Insurance Brokers",
  nameAr: "س", emirate: "Dubai", hq: "Head office" };

const FAMILIES = ["branch", "compliance", "corporate", "credit", "finance",
  "hr", "it", "office", "operations"];

/** Bank words a broker must never show in hiring text. */
const BANK_WORDS = new RegExp("\\b(teller|branch|relationship manager|" +
  "lending|bank|counter|deposits?|loans?|trade finance)\\b", "i");

/** Every string inside a value; keys are family names, not prose. */
const stringsOf = (v: unknown): string[] => {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(stringsOf);
  if (v !== null && typeof v === "object") {
    return Object.values(v).flatMap(stringsOf);
  }
  return [];
};

/** JSON with bigints written out (money is in fils, a bigint). */
const json = (v: unknown): string => JSON.stringify(v,
  (_k, x: unknown) => typeof x === "bigint" ? x.toString() : x);

afterEach(() => { activateWorkforce("default"); });

describe("hiring words for the bank stay exactly as they were", () => {
  it("returns the shipped text when no table is registered", () => {
    expect(hiringWord("seat.req-002", "shipped text"))
      .toBe("shipped text");
  });

  it("keeps the bank's duty, must and nice lines", () => {
    expect(jobDescriptionTemplate("teller", "dept-retail")).toContain(
      "Serve customers at the counter, in person and by phone.");
    expect(criteriaTemplate("relationship-manager").mustHave[1])
      .toBe("A book of clients");
    expect(criteriaTemplate("teller").mustHave).toEqual(
      ["Two years at a bank counter", "Arabic and English"]);
  });
});

describe("hiring words for the broker", () => {
  it("has a complete duty, must and nice table for every family", () => {
    activateWorkforce("broker", WHO);
    for (const key of ["hiring.duties", "hiring.must", "hiring.nice"]) {
      const t = registeredContent("broker", key) as Record<string,
        readonly string[]>;
      expect(Object.keys(t).sort()).toEqual(FAMILIES);
      for (const f of FAMILIES) expect(t[f]!.length).toBeGreaterThan(0);
    }
  });

  it("writes a broker duty, must and nice for a medical account job",
    () => {
      activateWorkforce("broker", WHO);
      const text = jobDescriptionTemplate("relationship-manager",
        "dept-corp");
      expect(text).toContain("Look after a book of company clients " +
        "with group medical cover.");
      expect(criteriaTemplate("relationship-manager")).toEqual({
        mustHave: ["Five years in medical insurance or health accounts",
          "A book of clients"],
        niceToHave: ["Knows group medical plan design"],
      });
    });

  it("puts broker wording on the requisition, seat and interview notes",
    () => {
      activateWorkforce("broker", WHO);
      const c = buildDemoCompany();
      const budget = json(hiringBudget(c));
      expect(budget).toContain("growth plan");
      expect(budget).toContain("principal broker to confirm");
      expect(budget).not.toMatch(/lending plan/);
      const moves = json(movesDataOf(c));
      expect(moves).toContain("Replaces the resigning medical account");
      expect(moves).toContain("Quoted a motor policy without errors");
      expect(moves).toContain("Strong medical account book");
      expect(moves).toContain("Knows the claims forms");
      expect(moves).not.toMatch(/Counted cash|Strong corporate book/);
      expect(moves).not.toMatch(/credit forms/);
    });

  it("has no bank word, no Arabic script and no 'approved' in any table",
    () => {
      activateWorkforce("broker", WHO);
      const keys = registeredKeys("broker").filter((k) =>
        k.startsWith("hiring."));
      expect(keys.length).toBeGreaterThanOrEqual(8);
      for (const key of keys) {
        for (const text of stringsOf(registeredContent("broker", key))) {
          expect(text, key).not.toMatch(BANK_WORDS);
          expect(text, key).not.toMatch(/[؀-ۿ]/);
          expect(text, key).not.toMatch(/approv/i);
        }
      }
    });
});
