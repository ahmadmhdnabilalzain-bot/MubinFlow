import { afterEach, describe, expect, it } from "vitest";
import { buildDemoCompany } from "../src/company";
import { ACCESS_SYSTEMS } from "../src/desk-more";
import { esignDocs } from "../src/wpe-esign";
import { governmentLetters } from "../src/wpe-gov-letters";
import { chatSeed } from "../src/wpe-messages";
import { policyLibrary } from "../src/wpe-policies";
import { incidents, policies } from "../src/wpe-safety";
import { activateWorkforce, type WorkforceIdentity } from "../src/workforce";

/** DB5: policies, letters and messages read the broker's own words, and
 * the bank's text is unchanged. */

const who: WorkforceIdentity = { name: "Sahra Demo Insurance Brokers",
  nameAr: "x", emirate: "Dubai" };
const BANK_WORDS = /\b(customers?|branch(es)?|counter|bank)\b/i;

afterEach(() => { activateWorkforce("default"); });

describe("DB5 broker policies and safety", () => {
  it("the bank keeps its customer and branch wording", () => {
    activateWorkforce("default");
    const c = buildDemoCompany();
    expect(policies(c).map((p) => p.name))
      .toContain("Customer data protection policy");
    expect(incidents(c).find((i) => i.id === "inc-003")?.what)
      .toContain("at the branch entrance");
    expect(incidents(c).find((i) => i.id === "inc-006")?.what)
      .toContain("counter chair");
    expect(policyLibrary().map((p) => p.id))
      .not.toContain("conflicts");
  });

  it("the broker says client, office and desk chair", () => {
    activateWorkforce("broker", who);
    const c = buildDemoCompany();
    const names = policies(c).map((p) => p.name);
    expect(names).toContain("Client data protection policy");
    expect(names.join(" ")).not.toMatch(/customer/i);
    const texts = incidents(c).map((i) => `${i.title} ${i.what}`).join(" ");
    expect(texts).toContain("at the office entrance");
    expect(texts).toContain("desk chair");
    expect(texts).not.toMatch(/branch|counter/i);
  });

  it("the broker's library adds the conflicts policy with sections", () => {
    activateWorkforce("broker", who);
    const conflicts = policyLibrary().find((p) => p.id === "conflicts");
    expect(conflicts?.title)
      .toBe("Conflicts of interest and insurer relationships");
    expect(conflicts?.sections.map((s) => s.number))
      .toEqual(["1.1", "1.2", "2.1", "2.2", "3.1", "3.2"]);
    const conduct = policyLibrary().find((p) => p.id === "conduct");
    expect(conduct?.sections.find((x) => x.number === "2.1")?.text)
      .toMatch(/Do not share client or/);
  });

  it("the broker's conduct policy says client, not customer", () => {
    activateWorkforce("broker", who);
    const conduct = policyLibrary().find((p) => p.id === "conduct");
    expect(conduct?.sections.find((x) => x.number === "2.1")?.text)
      .toMatch(/Do not share client or/);
    expect(conduct?.sections.map((s) => s.text).join(" "))
      .not.toMatch(/customer/i);
  });

  it("the broker's confidentiality form says client", () => {
    activateWorkforce("broker", who);
    const c = buildDemoCompany();
    const nda = esignDocs(c).filter((d) => d.kind === "confidentiality");
    const text = nda.flatMap((d) => d.lines).join(" ");
    expect(text).toMatch(/keep client and company/);
    expect(text).not.toMatch(/customer/i);
  });

  it("the broker's desk access list says Client records", () => {
    activateWorkforce("broker", who);
    expect(ACCESS_SYSTEMS.find((s) => s.id === "customers")?.name)
      .toBe("Client records");
    activateWorkforce("default");
    expect(ACCESS_SYSTEMS.find((s) => s.id === "customers")?.name)
      .toBe("Customer records");
  });
});

describe("DB5 broker messages and letters", () => {
  it("the broker's announcement says offices, not branches", () => {
    activateWorkforce("broker", who);
    const c = buildDemoCompany();
    const note = chatSeed(c).messages.find((m) => m.id === "ann-branches");
    expect(note?.text).toMatch(/^Office teams:/);
    expect(note?.text).toMatch(/offices close at 13:00/);
    expect(note?.text).not.toMatch(BANK_WORDS);
  });

  it("the bank keeps its branch announcement", () => {
    activateWorkforce("default");
    const c = buildDemoCompany();
    const note = chatSeed(c).messages.find((m) => m.id === "ann-branches");
    expect(note?.text).toMatch(/^Branch teams:/);
  });

  it("the broker names the regulator neutrally, the bank by name", () => {
    activateWorkforce("broker", who);
    const broker = governmentLetters(buildDemoCompany())
      .find((l) => l.id === "gl-004");
    expect(broker?.authority).toBe("The regulator");
    activateWorkforce("default");
    const bank = governmentLetters(buildDemoCompany())
      .find((l) => l.id === "gl-004");
    expect(bank?.authority).toBe("Health insurance regulator");
  });
});
