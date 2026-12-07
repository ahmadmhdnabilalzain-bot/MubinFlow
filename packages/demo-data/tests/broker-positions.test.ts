import { afterEach, describe, expect, it } from "vitest";
import { buildDemoCompany } from "../src/company";
import { roleProfiles } from "../src/grades";
import { workTasks } from "../src/work-today";
import {
  activateWorkforce, deptLabel, jobLabel, type WorkforceIdentity,
} from "../src/workforce";

const who: WorkforceIdentity = { name: "Sahra Demo Insurance Brokers",
  nameAr: "x", emirate: "Dubai", hq: "Head office" };

const BANK_WORDS = new RegExp("\\b(deposits?|withdrawals?|tellers?|counters?|" +
  "till|cash|savings|credit|loans?|lending|aml|kyc|nostro|cheque|" +
  "branch(es)?|customers?|relationship manager|core upgrade|regulator)\\b",
  "i");

describe("broker positions content", () => {
  afterEach(() => { activateWorkforce("default"); });

  it("every job, department and office key reads as a broker", () => {
    activateWorkforce("broker", who);
    expect(jobLabel("teller")).toBe("Motor producer");
    expect(jobLabel("accountant")).toBe("Commission accountant");
    expect(deptLabel("fin")).toBe("Finance and commissions");
    expect(deptLabel("credit")).toBe("Claims");
  });

  it("role profiles carry no bank prose", () => {
    activateWorkforce("broker", who);
    const c = buildDemoCompany();
    const profiles = roleProfiles(c);
    expect(profiles.length).toBeGreaterThanOrEqual(22);
    for (const r of profiles) {
      const text = [r.purpose, ...r.responsibilities].join(" ");
      expect(text, r.jobKey).not.toMatch(BANK_WORDS);
      expect(r.responsibilities.length, r.jobKey).toBeGreaterThan(0);
    }
    const producer = profiles.find((r) => r.jobKey === "teller")!;
    expect(producer.purpose).toMatch(/motor cover/);
  });

  it("daily tasks carry no bank prose", () => {
    activateWorkforce("broker", who);
    const tasks = workTasks(buildDemoCompany());
    expect(tasks.length).toBeGreaterThan(50);
    for (const t of tasks) {
      expect(t.title, t.id).not.toMatch(BANK_WORDS);
    }
    expect(tasks.some((t) => /motor quotes/.test(t.title))).toBe(true);
    const projects = tasks.flatMap((t) =>
      t.linkedTo?.type === "project" ? [t.linkedTo.label] : []);
    expect(projects).toContain("Medical client onboarding review");
  });

  it("the bank keeps its own prose, byte for byte", () => {
    activateWorkforce("default");
    const c = buildDemoCompany();
    const teller = roleProfiles(c).find((r) => r.jobKey === "teller")!;
    expect(teller.purpose)
      .toBe("Serves customers at the counter with cash and payments.");
    expect(workTasks(c).some((t) => t.title === "Balance the till at close"))
      .toBe(true);
  });
});
