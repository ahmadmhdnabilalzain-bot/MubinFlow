import { afterEach, describe, expect, it } from "vitest";
import {
  alumniSeed, businessTrips, decisionsSeed, endingsSeed,
  intelAccessSystems, lawSources, pulseGroupOfDept, pulseSeed,
  regulatedSeed, surveyGroupOfDept, surveySeed, wikiSeed,
} from "../src/intel-broker";
import {
  ALUMNI_SEED, DECISIONS_SEED, INTEL_ACCESS_SYSTEMS, PULSE_GROUP_OF_DEPT,
  PULSE_SEED, REGULATED, SEEDED_ENDINGS, SURVEY_SEED, WIKI_SEED,
} from "../src/intel-people-seed";
import { BUSINESS_TRIPS } from "../src/intel-pay-travel";
import { LAW_SOURCES } from "../src/intel-governance-law";
import { regulatedForGrade } from "../src/intel-workforce";
import { PENSION_NOT_COMPUTED } from "../src/pension";
import { activateWorkforce, jobLabel, type WorkforceId,
  type WorkforceIdentity } from "../src/workforce";

const who: WorkforceIdentity = { name: "Sahra Demo Insurance Brokers",
  nameAr: "x", emirate: "Dubai" };

/** Words that make a text read as a bank or name a bank's regulator. */
const BANK_WORDS = new RegExp("\\b(teller|deposit|savings|branch(es)?|" +
  "customers?|card settlement|cash|relationship|credit|core banking|" +
  "corporate banking|lending|digital sign-up|cbuae|central bank|" +
  "non-objection|authorised|material-risk|abu dhabi)", "i");

const text = (x: unknown): string => JSON.stringify(x);

describe("broker intel content (DB6)", () => {
  afterEach(() => { activateWorkforce("default"); });

  it("leaves every shipped table untouched for the other workforces",
    () => {
      const ids: WorkforceId[] = ["default", "bank", "insurer",
        "construction"];
      for (const id of ids) {
        activateWorkforce(id, who);
        expect(decisionsSeed()).toBe(DECISIONS_SEED);
        expect(alumniSeed()).toBe(ALUMNI_SEED);
        expect(wikiSeed()).toBe(WIKI_SEED);
        expect(intelAccessSystems()).toBe(INTEL_ACCESS_SYSTEMS);
        expect(regulatedSeed()).toBe(REGULATED);
        expect(endingsSeed()).toBe(SEEDED_ENDINGS);
        expect(surveySeed()).toBe(SURVEY_SEED);
        expect(pulseSeed()).toBe(PULSE_SEED);
        expect(pulseGroupOfDept()).toBe(PULSE_GROUP_OF_DEPT);
        expect(businessTrips()).toBe(BUSINESS_TRIPS);
        expect(lawSources()).toBe(LAW_SOURCES);
        expect(regulatedForGrade(9)).toBe("authorised");
        expect(PENSION_NOT_COMPUTED.en).toContain("Abu Dhabi");
      }
    });

  it("keeps the bank words in the shipped tables (the proof it moved)",
    () => {
      activateWorkforce("default", who);
      expect(text(decisionsSeed())).toMatch(/relationship manager/);
      expect(text(wikiSeed())).toMatch(/card settlement/i);
      expect(text(lawSources())).toMatch(/CBUAE/);
      expect(intelAccessSystems()).toContain("Core banking");
    });

  describe("with the broker active", () => {
    const on = (): void => { activateWorkforce("broker", who); };

    it("has no bank word in the decision log, notes or systems", () => {
      on();
      expect(text(decisionsSeed())).not.toMatch(BANK_WORDS);
      expect(text(wikiSeed())).not.toMatch(BANK_WORDS);
      expect(text(intelAccessSystems())).not.toMatch(BANK_WORDS);
      expect(intelAccessSystems()).toContain("Broking system");
    });

    it("keeps ids, dates and results of the decision log", () => {
      on();
      const was = DECISIONS_SEED.map((d) => [d.id, d.reviewOn, d.result]);
      const now = decisionsSeed().map((d) => [d.id, d.reviewOn, d.result]);
      expect(now).toEqual(was);
    });

    it("names alumni's last job as the broker's label table does", () => {
      on();
      for (const a of alumniSeed()) {
        if (["al-001", "al-002", "al-004", "al-005"].includes(a.id)) {
          expect(a.lastJobText).toBe(jobLabel(a.lastJobKey));
        }
      }
      expect(text(alumniSeed().map((a) => a.lastJobText)))
        .not.toMatch(/teller|relationship|credit/i);
    });

    it("flags nobody as regulated and ends the seeded exit plainly",
      () => {
        on();
        expect(regulatedSeed()).toEqual({});
        expect(endingsSeed().map((e) => e.regulated))
          .toEqual(["none"]);
        expect(regulatedForGrade(10)).toBeNull();
      });

    it("names the survey and pulse groups for a broker", () => {
      on();
      const groups = [...surveySeed(), ...pulseSeed()].map((r) => r.group);
      expect(groups).not.toContain("Retail and branches");
      expect(groups).not.toContain("Corporate and credit");
      expect(new Set(Object.values(surveyGroupOfDept())))
        .toContain("Motor sales and offices");
      expect(surveySeed().length).toBe(SURVEY_SEED.length);
      expect(pulseSeed().map((r) => r.value))
        .toEqual(PULSE_SEED.map((r) => r.value));
    });

    it("drops the bank rulebook from the law watch, names no authority",
      () => {
        on();
        const list = lawSources();
        expect(list.some((x) => x.id === "src-cbuae")).toBe(false);
        expect(text(list)).not.toMatch(/CBUAE|Central Bank/i);
        const own = list.find((x) => x.id === "src-regulator-broker");
        expect(own?.body).toBe("The regulator");
        expect(own?.url).toBe("");
        expect(list.length).toBe(LAW_SOURCES.length);
      });

    it("renames the credit committee trip and keeps the rest", () => {
      on();
      const t = businessTrips();
      expect(text(t)).not.toMatch(/credit/i);
      expect(t.map((x) => [x.id, x.from, x.to, x.destination]))
        .toEqual(BUSINESS_TRIPS.map((x) => [x.id, x.from, x.to,
          x.destination]));
    });

    it("words the pension line without Abu Dhabi", () => {
      on();
      expect(PENSION_NOT_COMPUTED.en).not.toMatch(/abu dhabi/i);
      expect(PENSION_NOT_COMPUTED.en).toContain("must be confirmed");
      expect(PENSION_NOT_COMPUTED.en).toContain("Not included");
    });
  });
});
