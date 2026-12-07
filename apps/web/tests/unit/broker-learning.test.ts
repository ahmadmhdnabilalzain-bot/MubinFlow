import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { activeWorkforce } from "@payroll/demo-data/workforce";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { COURSES, PATHS } from "../../src/learning/courses";
import {
  BROKER_COURSES,
  BROKER_PATHS,
} from "../../src/learning/courses-broker";
import { learnView } from "../../src/learning/store";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * The broker's learning content (broker edition, DB4): with the broker
 * company active the catalogue, the people's departments and the
 * certificates use the broker's words; the bank's stay as they are.
 */
const BANK_WORD =
  /\bbank|branch|teller|retail|customer|credit|loan|corporate|zarqan/i;

const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
const start = (): DemoState => ({ ...INITIAL, role: "hr" });

afterEach(() => { setTenantConfig(null); });

describe("the broker's learning catalogue", () => {
  it("is the broker's own, and free of bank words", () => {
    setTenantConfig(config("sahra"));
    expect(activeWorkforce().seed.id).toBe("broker");
    const view = learnView(buildDemoSource().at({}), start());
    expect(view.courses.map((c) => c.id)).toEqual(BROKER_COURSES
      .map((c) => c.id));
    const titles = view.courses.map((c) => c.title.en);
    expect(titles).toContain("Motor cover basics");
    expect(titles).toContain("Claims handling basics");
    expect(titles.some((t) => BANK_WORD.test(t))).toBe(false);
    expect(view.paths.map((p) => p.id)).toContain("p-products");
    const about = view.paths.map((p) => p.about.en).join(" ");
    expect(BANK_WORD.test(about)).toBe(false);
  });

  it("gives every broker course and path an Arabic field (English)",
    () => {
      for (const c of BROKER_COURSES) {
        expect(c.title.ar).toBe(c.title.en);
      }
      for (const p of BROKER_PATHS) {
        expect(p.courseIds.every((id) => BROKER_COURSES
          .some((c) => c.id === id))).toBe(true);
      }
    });

  it("seeds the broker's departments and records, not the bank's",
    () => {
      setTenantConfig(config("sahra"));
      const view = learnView(buildDemoSource().at({}), start());
      const ids = new Set(view.enrols.map((e) => e.courseId));
      expect(ids.has("c-credit")).toBe(false);
      expect(ids.has("c-claims")).toBe(true);
      const certs = view.certs.map((c) => c.title);
      expect(certs.some((t) => BANK_WORD.test(t))).toBe(false);
    });
});

describe("the bank's learning catalogue stays as it was", () => {
  it("uses the bank's courses and paths when no broker is active", () => {
    const view = learnView(buildDemoSource().at({}), start());
    expect(view.courses.map((c) => c.id)).toEqual(COURSES.map((c) => c.id));
    expect(view.paths.map((p) => p.id)).toEqual(PATHS.map((p) => p.id));
    expect(view.courses.map((c) => c.title.en)).toContain("Bank induction");
  });
});
