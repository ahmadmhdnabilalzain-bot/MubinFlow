import { afterEach, describe, expect, it } from "vitest";
import {
  activateWorkforce,
  type WorkforceIdentity,
} from "@payroll/demo-data/workforce";
import {
  SAMPLE_CVS,
  sampleCvs,
  SEEDED_CVS,
  seededCvOf,
  skillsFor,
} from "../../src/demo/data/recruiting-cv";
import { EN } from "../../src/recruiting/ats/words-en";
import { devplanSeed, SEED } from "../../src/talentx/devplan/seed";

/**
 * Broker hiring words in the app (DB3): the recruiting words, the CV
 * samples and skills, and the development plan seed. The bank's values
 * are the shipped ones; the broker's replace them.
 */
const WHO: WorkforceIdentity = { name: "Sahra Demo Insurance Brokers",
  nameAr: "س", emirate: "Dubai", hq: "Head office" };

afterEach(() => { activateWorkforce("default"); });

describe("recruiting words for the bank stay as they were", () => {
  it("keeps the bank's sample labels and office rule", () => {
    expect(EN["sample.sample-rm"]).toBe("relationship manager");
    expect(EN["save.office"]).toBe("Only HR and the General Manager " +
      "save a candidate.");
  });

  it("keeps the bank's CV samples, skills, CVs and devplan seed", () => {
    expect(sampleCvs()).toBe(SAMPLE_CVS);
    expect(skillsFor("teller")).toContain("cash handling");
    expect(seededCvOf("cand-004")).toContain("corporate banking");
    expect(devplanSeed()).toBe(SEED);
  });
});

describe("recruiting words for the broker", () => {
  it("names the samples and the office rule in broker words", () => {
    activateWorkforce("broker", WHO);
    expect(EN["sample.sample-rm"]).toBe("medical account handler");
    expect(EN["sample.sample-arabic"]).toBe("motor producer");
    expect(EN["save.office"]).toBe("Only HR and the principal broker " +
      "save a candidate.");
    expect(EN["w.read"]).toContain("principal broker");
  });

  it("gives the CV reader broker samples, with the same ids", () => {
    activateWorkforce("broker", WHO);
    const ids = sampleCvs().map((x) => x.id);
    expect(ids).toEqual(SAMPLE_CVS.map((x) => x.id));
    expect(sampleCvs().find((x) => x.id === "sample-rm")!.text)
      .toContain("Medical account handler");
    for (const x of sampleCvs()) {
      expect(x.text, x.id).not.toMatch(/[؀-ۿ]/);
    }
  });

  it("reads a motor producer against motor skills", () => {
    activateWorkforce("broker", WHO);
    expect(skillsFor("teller")).toContain("motor cover");
    expect(skillsFor("teller")).not.toContain("cash handling");
    expect(skillsFor("hr-manager")).toContain("teamwork");
  });

  it("has a broker CV for every seeded candidate, and no bank wording",
    () => {
      activateWorkforce("broker", WHO);
      for (const id of Object.keys(SEEDED_CVS)) {
        const text = seededCvOf(id);
        expect(text, id).toBeDefined();
        expect(text, id).not.toMatch(/\b(banking|banker|bank|teller)\b/i);
      }
      expect(seededCvOf("cand-004")).toContain("Medical account handler");
      expect(seededCvOf("cand-999")).toBeUndefined();
    });

  it("words the development plan seed for the broker, not the bank",
    () => {
      activateWorkforce("broker", WHO);
      const plan = devplanSeed();
      const goal = plan.find((e) => e.id === "dseed-3")!;
      expect(goal.p).toMatchObject({ title: "Take on the claims review" });
      const course = plan.find((e) => e.id === "dseed-21")!;
      expect(course.p).toMatchObject({
        title: "Claims assessment for account handlers",
      });
      // The events themselves are unchanged; only the words move.
      expect(plan.map((e) => e.id)).toEqual(SEED.map((e) => e.id));
      expect(SEED.find((e) => e.id === "dseed-3")!.p)
        .toMatchObject({ title: "Take on the cash-up review" });
    });
});
