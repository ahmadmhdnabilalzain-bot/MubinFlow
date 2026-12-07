import { afterEach, describe, expect, it } from "vitest";
import { activateWorkforce } from "@payroll/demo-data/workforce";
import { FIELDS } from "../../src/mailmerge/fields";
import { sampleById } from "../../src/mailmerge/library";

/** DB5: the mail-merge branch field and welcome letter say office for
 * the broker and branch for the bank. The Arabic is not changed. */

const who = { name: "Sahra Demo Insurance Brokers", nameAr: "x",
  emirate: "Dubai" };
const branch = () => FIELDS.find((f) => f.key === "branch")!;
const welcome = () => sampleById("lib-welcome")!;

afterEach(() => { activateWorkforce("default"); });

describe("mail-merge branch field and welcome letter", () => {
  it("the bank keeps Branch and the branch letter", () => {
    activateWorkforce("default");
    expect(branch().label.en).toBe("Branch");
    expect(welcome().body.en).toContain("our {{branch}} branch.");
    expect(welcome().summary.en).toBe(
      "A first-day welcome with manager and branch.");
  });

  it("the broker says Office and the office letter", () => {
    activateWorkforce("broker", who);
    expect(branch().label.en).toBe("Office");
    expect(welcome().body.en).toContain("our {{branch}} office.");
    expect(welcome().summary.en).toBe(
      "A first-day welcome with manager and office.");
    // The {{branch}} merge key stays; the words around it do not.
    expect(welcome().body.en.replace("{{branch}}", "")).not.toMatch(/branch/i);
  });

  it("the Arabic is the same for both workforces", () => {
    activateWorkforce("default");
    const bankAr = welcome().body.ar;
    activateWorkforce("broker", who);
    expect(welcome().body.ar).toBe(bankAr);
  });
});
