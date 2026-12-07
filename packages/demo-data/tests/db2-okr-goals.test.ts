import { afterEach, describe, expect, it } from "vitest";
import {
  APPR_TEMPLATES,
  apprSeed,
  buildDemoCompany,
  goalViews,
  okrSeed,
} from "../src/index";
import {
  activateWorkforce,
  SHIPPED_WORDS,
  type WorkforceIdentity,
} from "../src/workforce";

/**
 * DB2: OKR, goals and appraisal wording. With the broker workforce
 * active the bank's words are gone and the broker's are there; with
 * any other workforce the shipped tables are read unchanged.
 */
const NAME = "Sahra Demo Insurance Brokers";
const WHO: WorkforceIdentity = { name: NAME, nameAr: "x", emirate: "Dubai",
  words: { ...SHIPPED_WORDS, theEmployer: NAME, TheEmployer: NAME } };
const BANK = new RegExp(["deposit", "teller", "savings", "branch",
  "customer", "counter", "cheque", "\\bcard\\b", "credit", "loan",
  "lending", "\\bbank(ing)?\\b"].join("|"), "i");

afterEach(() => { activateWorkforce("default"); });

function wordsOf(): string[] {
  const c = buildDemoCompany();
  const o = okrSeed(c);
  const a = apprSeed(c);
  return [
    ...o.objectives.flatMap((x) => [x.title, x.why]),
    ...o.keyResults.map((x) => x.title),
    ...o.initiatives.map((x) => x.title),
    ...o.reviews.flatMap((x) => [x.summary, ...x.decisions]),
    ...goalViews(c).map((g) => g.title),
    ...APPR_TEMPLATES.flatMap((t) => [t.name,
      ...t.competencies.flatMap((k) => [k.title, k.asks])]),
    ...a.cycles.map((x) => x.name),
    ...a.reviews.flatMap((r) => r.self?.training ?? []),
  ];
}

describe("the broker's objectives and goals", () => {
  it("carry no bank word", () => {
    activateWorkforce("broker", WHO);
    const bad = wordsOf().filter((s) => BANK.test(s));
    expect(bad).toEqual([]);
  });

  it("say what a broker of motor and medical cover would", () => {
    activateWorkforce("broker", WHO);
    const all = wordsOf().join("\n");
    for (const s of ["New policies placed this year",
      "Serve every client faster and better",
      "Move more clients to online renewals",
      "Commission income as a share of plan",
      "Claims filed with the insurer within 2 days",
      "New motor policies placed", "Client focus",
      "Offices and operations review, Q4 2026",
      "Client conversations", "Finish the office induction"]) {
      expect(all, s).toContain(s);
    }
  });

  it("keep every id, link and figure rule of the shipped tables", () => {
    activateWorkforce("default");
    const bank = okrSeed(buildDemoCompany());
    activateWorkforce("broker", WHO);
    const c = buildDemoCompany();
    const own = okrSeed(c);
    const key = (xs: { id: string }[]) => xs.map((x) => x.id).sort();
    expect(key(own.objectives)).toEqual(key(bank.objectives));
    expect(key(own.keyResults)).toEqual(key(bank.keyResults));
    expect(key(own.initiatives)).toEqual(key(bank.initiatives));
    const goals = new Set(goalViews(c).map((g) => g.id));
    for (const k of own.keyResults) {
      if (k.source?.kind === "goal") expect(goals.has(k.source.goalId))
        .toBe(true);
    }
    for (const k of own.keyResults.filter((x) => x.unit !== "money")) {
      for (const v of [k.start, k.target, k.current]) {
        expect([k.id, Math.abs(v) < 1000]).toEqual([k.id, true]);
      }
    }
  });
});

describe("the bank's objectives and goals did not move", () => {
  it("still read as a bank, under every non-broker workforce", () => {
    for (const id of ["default", "bank", "insurer"] as const) {
      activateWorkforce(id, id === "default" ? undefined : WHO);
      const all = wordsOf().join("\n");
      for (const s of ["New customer deposits this year",
        "Move more customers to digital banking",
        "New savings accounts opened", "Customer focus",
        "Branches and operations review, Q4 2026",
        "Customer conversations", "Finish the branch induction"]) {
        expect(all, `${id}: ${s}`).toContain(s);
      }
    }
  });
});
