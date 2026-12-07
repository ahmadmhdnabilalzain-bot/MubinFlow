import { afterEach, describe, expect, it } from "vitest";
import { buildDemoCompany } from "../src/company";
import { gradeLadder, reportsTo } from "../src/grades";
import { activateWorkforce, content, type WorkforceIdentity }
  from "../src/workforce";

/**
 * B2: the grade text and the dotted line that said "branch" and
 * "customer" read as a broker's under the broker workforce; the
 * bank's words are byte-identical.
 */
const who: WorkforceIdentity = { name: "Sahra Demo Insurance Brokers",
  nameAr: "x", emirate: "Dubai", hq: "Head office" };
const BANK_GRADE7 = "Runs a team, a branch or a client book and answers " +
  "for its results.";
const grade7 = (): string =>
  gradeLadder(buildDemoCompany()).find((g) => g.grade === 7)!.summary;
const dottedFor = (): string | undefined =>
  reportsTo(buildDemoCompany(), "emp-025")!.dotted?.for;

describe("B2 people words (demo-data)", () => {
  afterEach(() => { activateWorkforce("default"); });

  it("the bank keeps its grade text and dotted line", () => {
    expect(grade7()).toBe(BANK_GRADE7);
    expect(dottedFor()).toBe("customer risk reviews");
  });

  it("the broker says office and client", () => {
    activateWorkforce("broker", who);
    expect(grade7()).toBe("Runs a team, an office or a client book and " +
      "answers for its results.");
    expect(grade7()).not.toMatch(/branch/i);
    expect(dottedFor()).toBe("client risk reviews");
  });

  it("the other workforces fall back to the shipped words", () => {
    activateWorkforce("insurer", who);
    expect(content("b2.grade.7", "shipped")).toBe("shipped");
    expect(content("b2.engage.words", {})).toEqual({});
  });
});
