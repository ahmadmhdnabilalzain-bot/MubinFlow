import { afterEach, describe, expect, it } from "vitest";
import { buildDemoCompany } from "../src/company";
import { attendanceDevices } from "../src/wpd-templates";
import {
  SKILLS,
  skillIdsFor,
  skillMatrix,
  skillSummary,
  TRAINING_COURSES,
  trainingCourseViews,
  trainingRecords,
} from "../src/wpd-talent";
import { activateWorkforce, type WorkforceIdentity } from "../src/workforce";

/**
 * The broker's skills, courses and training (broker edition, DB4).
 * With the broker active the bank's words are gone and the broker's
 * are present; with the bank active the bank's tables are unchanged.
 */
const WHO: WorkforceIdentity = { name: "Sahra Demo Insurance Brokers",
  nameAr: "س", emirate: "Dubai", hq: "Head office" };
const BANK_WORD = new RegExp("\\bbank(ing)?\\b|teller|branch(es)?|" +
  "retail|customer|credit|loan|corporate|Zarqan|underwrit|Khalidiya|" +
  "Al Ain|cash", "i");

afterEach(() => { activateWorkforce("default"); });

describe("the broker's skills", () => {
  it("replaces the bank's branch and credit skills with broker ones",
    () => {
      activateWorkforce("broker", WHO);
      const names = skillSummary(buildDemoCompany()).map((s) => s.name);
      expect(names).toContain("Client service");
      expect(names).toContain("Claims handling");
      expect(names).toContain("Quotation and placement");
      expect(names).toContain("Complaint handling");
      expect(names.some((n) => BANK_WORD.test(n))).toBe(false);
    });

  it("gives each department its own skills", () => {
    activateWorkforce("broker", WHO);
    expect(skillIdsFor({ departmentId: "dept-retail", grade: 2 } as never))
      .toEqual(["sk-customer", "sk-cash", "sk-data"]);
    expect(skillIdsFor({ departmentId: "dept-credit", grade: 5 } as never))
      .toEqual(["sk-claims", "sk-aml", "sk-data"]);
    expect(skillMatrix(buildDemoCompany()).every((r) => r.skills.every(
      (s) => s.name.length > 0))).toBe(true);
  });

  it("keeps the bank's skills exactly when the bank is active", () => {
    const names = skillSummary(buildDemoCompany()).map((s) => s.name);
    expect(names).toContain("Customer service");
    expect(names).toContain("Credit analysis");
    expect(names).toEqual(SKILLS.map((s) => s.name));
  });
});

describe("the broker's courses and training", () => {
  it("names the broker's courses and keeps the shared keys", () => {
    activateWorkforce("broker", WHO);
    const views = trainingCourseViews(buildDemoCompany());
    const ids = views.map((v) => v.id);
    expect(ids).toEqual(expect.arrayContaining(["tr-induction", "tr-aml",
      "tr-data", "tr-fire", "tr-lead", "tr-motor", "tr-medical",
      "tr-claims", "tr-complaints"]));
    const names = views.map((v) => v.name);
    expect(names).toEqual(expect.arrayContaining(["Motor cover basics",
      "Medical plan benefits", "Claims handling basics",
      "Complaint handling"]));
    expect(names.some((n) => BANK_WORD.test(n))).toBe(false);
  });

  it("has no bank word in any course audience", () => {
    activateWorkforce("broker", WHO);
    const audiences = trainingCourseViews(buildDemoCompany())
      .map((v) => v.audience);
    expect(audiences.some((a) => BANK_WORD.test(a))).toBe(false);
    expect(audiences.join(" ")).toContain("Motor sales");
  });

  it("books the broker-only courses for the right departments", () => {
    activateWorkforce("broker", WHO);
    const recs = trainingRecords(buildDemoCompany());
    const motor = recs.filter((r) => r.courseId === "tr-motor");
    expect(motor.length).toBeGreaterThan(0);
    expect(motor.every((r) => r.status === "done" ||
      r.status === "to-do")).toBe(true);
    expect(recs.some((r) => r.courseId === "tr-claims")).toBe(true);
  });

  it("keeps the bank's courses and records exactly for the bank", () => {
    const names = TRAINING_COURSES.map((t) => t.name);
    expect(names).toContain("Anti-money-laundering refresher");
    const recs = trainingRecords(buildDemoCompany());
    expect(recs.some((r) => r.courseId === "tr-motor")).toBe(false);
    expect(recs.some((r) => r.courseId === "tr-claims")).toBe(false);
  });
});

describe("the reader devices", () => {
  it("calls the branch reader the office reader for the broker", () => {
    activateWorkforce("broker", WHO);
    const labels = attendanceDevices(buildDemoCompany())
      .map((d) => d.label);
    expect(labels).toContain("Office reader");
    expect(labels).not.toContain("Branch reader");
  });

  it("keeps the branch reader for the bank", () => {
    const labels = attendanceDevices(buildDemoCompany())
      .map((d) => d.label);
    expect(labels).toContain("Branch reader");
  });
});
