import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { afterEach, describe, expect, it } from "vitest";
import {
  byName, capital, documentLine, whenText,
} from "../../src/broker-compliance/format";
import { activityRows } from "../../src/broker-compliance/rows";
import { BROKER_LEDE, inboxLede } from "../../src/home/inbox/broker-ledes";
import { BROKER_HIDDEN, placeArea } from "../../src/nav/broker-places";
import { AREAS as IT } from "../../src/nav/areas/it";
import { AREAS as FLEET } from "../../src/nav/areas/fleet";
import { setTenantConfig } from "../../src/tenant/tenant";

const use = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
};
afterEach(() => setTenantConfig(null));

// OB1: each slot has its own person; PR-01 (the first slot of the
// employee seat) is emp-018, AH-01 is still emp-017.
const NAMES: Record<string, string> = { "emp-017": "Amal Demo",
  "emp-018": "Bea Demo" };
const nameOf = (id: string): string => NAMES[id] ?? "";

describe("compliance rows: dates, names, sentences", () => {
  it("reads dates as words, with the time when there is one", () => {
    expect(whenText("2026-10-26", "en")).toBe("26 October 2026");
    expect(whenText("2026-10-26T09:01", "en"))
      .toBe("26 October 2026, 09:01");
    expect(whenText("not a date", "en")).toBe("not a date");
  });

  it("shows a staff slot or a seat as the person's name", () => {
    expect(byName("AH-01", nameOf)).toBe("Amal Demo");
    expect(byName("employee", nameOf)).toBe("Bea Demo");
    expect(byName("AH-02", nameOf)).toBe("AH-02");
    expect(byName("someone else", nameOf)).toBe("someone else");
  });

  it("starts a sentence with a capital", () => {
    expect(capital("call recording withdrawn")).toBe(
      "Call recording withdrawn");
    expect(capital("")).toBe("");
  });

  it("does not repeat the document kind in its title", () => {
    expect(documentLine("Emirates ID", "Emirates ID (SAMPLE)"))
      .toBe("Emirates ID on file (sample)");
    expect(documentLine("Policy schedule", "Schedule POL-076 (SAMPLE)"))
      .toBe("Policy schedule on file: Schedule POL-076 (SAMPLE)");
  });

  it("builds every real row in that shape", () => {
    const rows = activityRows(buildBrokerBook(), [], []);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.what.charAt(0)).toBe(r.what.charAt(0).toUpperCase());
      expect(r.what).not.toMatch(/: Emirates ID \(SAMPLE\)/);
    }
  });
});

describe("the wording gate: broker against bank", () => {
  const shipped = "News from HR and the General manager.";

  it("gives the broker its own lines, in English", () => {
    expect(inboxLede("notices", true, "en", shipped))
      .toBe(BROKER_LEDE.notices);
    expect(inboxLede("tasks", true, "en", "x")).toBe(BROKER_LEDE.tasks);
  });

  it("gives the bank the shipped line byte for byte", () => {
    expect(inboxLede("notices", false, "en", shipped)).toBe(shipped);
    expect(inboxLede("tasks", false, "ar", "مهام")).toBe("مهام");
    expect(inboxLede("tasks", true, "ar", "مهام")).toBe("مهام");
  });

  it("keeps the broker's lines free of banned words", () => {
    for (const t of Object.values(BROKER_LEDE)) {
      expect(t).not.toMatch(/approved/i);
    }
  });

  it("hides the office-running chips for a broker only", () => {
    const all = [...IT, ...FLEET];
    const hidden = all.filter((a) => BROKER_HIDDEN.has(a.id));
    expect(hidden.map((a) => a.label.en).sort()).toEqual([
      "Company cars", "Equipment records", "Fleet reminders", "IT stock",
      "Traffic fines"]);
    use("zarqan");
    for (const a of hidden) expect(placeArea(a)).toBe(a);
    use("sahra");
    for (const a of hidden) expect(placeArea(a).roles).toEqual([]);
    const req = all.find((a) => a.id === "it.requests")!;
    expect(placeArea(req).roles).toEqual(req.roles);
  });
});
