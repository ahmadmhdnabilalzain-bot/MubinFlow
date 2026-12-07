import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import {
  QuoteBuilderError, bp, rateMotor, vatOf, motorOption, optionNet,
  type MotorRisk, type MotorRated,
} from "../../src/quotebuilder";
import { MOTOR_TABLES, aedF, motorOf } from "../fixtures/quotebuilder-tables";

const ctx = { asOfYear: 2026 };
const risk = (o: Partial<MotorRisk> = {}): MotorRisk => ({
  line: "motor", vehicleClass: "sedan", valueFils: aedF(80_000), year: 2023,
  use: "private", driverAge: 35, yearsNoClaim: 3, cover: "comprehensive",
  emirate: "dubai", ...o });
const ok = (r: ReturnType<typeof rateMotor>): MotorRated => {
  if (!r.eligible) throw new Error(r.reasons.join(" "));
  return r;
};

describe("rounding helpers", () => {
  it("VAT is 5%, half up to the fil", () => {
    expect(vatOf(fils(10n))).toBe(1n); // 0.5 -> 1
    expect(vatOf(fils(9n))).toBe(0n); // 0.45 -> 0
    expect(vatOf(fils(30n))).toBe(2n); // 1.5 -> 2
    expect(vatOf(fils(29n))).toBe(1n); // 1.45 -> 1
    expect(vatOf(fils(216_000n))).toBe(10_800n);
  });
  it("bp rounds half up", () => {
    expect(bp(fils(1n), 5_000)).toBe(1n); // 0.5 -> 1
    expect(bp(fils(3n), 5_000)).toBe(2n); // 1.5 -> 2
    expect(bp(fils(1n), 4_999)).toBe(0n);
  });
});

describe("rateMotor comprehensive", () => {
  const t = motorOf("najma");
  it("works the documented example to the fil", () => {
    const r = ok(rateMotor(risk(), t, ctx));
    // 3.00% of 80,000 = 2,400.00; no-claim 3 yrs 90% = 2,160.00
    expect(r.premium).toBe(216_000n);
    expect(r.vat).toBe(10_800n);
    expect(r.total).toBe(226_800n);
    expect(r.subtotal).toBe(216_000n);
    expect(r.excess).toBe(aedF(500));
    expect(r.why[0]).toContain("Base: 3% of the vehicle value AED 80,000.00");
    expect(r.why.at(-1)).toContain("VAT at 5%");
  });
  it("is deterministic", () => {
    expect(rateMotor(risk(), t, ctx)).toEqual(rateMotor(risk(), t, ctx));
  });
  it("rounds each factor half up to the fil", () => {
    // value 100,001 fils at 350bp (low band) = 3,500.035 -> 3,500
    const r = ok(rateMotor(risk({ valueFils: fils(100_001n), yearsNoClaim: 1,
      driverAge: 30 }), { ...t, minimumPremium: fils(0n) }, ctx));
    expect(r.premium).toBe(3_325n); // 3,500 x 95% = 3,325 exactly
    const r2 = ok(rateMotor(risk({ valueFils: fils(100_100n), yearsNoClaim: 1,
      driverAge: 30 }), { ...t, minimumPremium: fils(0n) }, ctx));
    // 100,100 x 3.5% = 3,503.5 -> 3,504; x 95% = 3,328.8 -> 3,329
    expect(r2.premium).toBe(3_329n);
  });
  it("applies the minimum premium floor", () => {
    const r = ok(rateMotor(risk({ valueFils: aedF(10_000) }), t, ctx));
    expect(r.premium).toBe(aedF(1_500)); // 10,000 x 3.5% x .9 = 315
    expect(r.why.join(" ")).toContain("minimum premium");
  });
  it("rounds VAT on a tiny floor", () => {
    const r = ok(rateMotor(risk({ valueFils: fils(100n) }),
      { ...t, minimumPremium: fils(10n) }, ctx));
    expect([r.premium, r.vat, r.total]).toEqual([10n, 1n, 11n]);
  });
  it.each([
    [{ driverAge: 22 }, 280_800n], // 2,400 x 1.3 x .9
    [{ driverAge: 72 }, 259_200n],
    [{ yearsNoClaim: 0 }, 240_000n],
    [{ yearsNoClaim: 7 }, 204_000n], // 85%
    [{ year: 2020 }, 226_800n], // 6 yrs old x 1.05
    [{ year: 2014 }, 248_400n], // 12 yrs old x 1.15
    [{ use: "business" as const }, 237_600n],
    [{ use: "hire" as const }, 280_800n],
    [{ emirate: "sharjah" as const }, 205_200n],
  ])("factor case %#", (o, premium) => {
    expect(ok(rateMotor(risk(o), t, ctx)).premium).toBe(BigInt(premium));
  });
  it("picks the value band", () => {
    const p = (v: number): bigint =>
      ok(rateMotor(risk({ valueFils: aedF(v), yearsNoClaim: 0 }),
        { ...t, minimumPremium: fils(0n) }, ctx)).premium;
    expect(p(40_000)).toBe(aedF(40_000) * 350n / 10_000n);
    expect(p(50_000)).toBe(aedF(50_000) * 300n / 10_000n); // edge: upper band
    expect(p(200_000)).toBe(aedF(200_000) * 280n / 10_000n);
  });
});

describe("rateMotor third party and eligibility", () => {
  const t = motorOf("najma");
  it("third party is a flat price per class", () => {
    const r = ok(rateMotor(risk({ cover: "third_party" }), t, ctx));
    expect(r.premium).toBe(aedF(800));
    expect(r.vat).toBe(aedF(40));
    expect(r.excess).toBe(0n);
    const s = ok(rateMotor(risk({ cover: "third_party",
      vehicleClass: "luxury" }), t, ctx));
    expect(s.premium).toBe(aedF(1_800));
  });
  it("a class with no price is not offered", () => {
    const r = rateMotor(risk({ cover: "third_party" }),
      { ...t, thirdPartyPrices: {} }, ctx);
    expect(r.eligible).toBe(false);
  });
  it("too old a vehicle is ineligible, with a reason", () => {
    const r = rateMotor(risk({ year: 2005 }), t, ctx);
    expect(r.eligible).toBe(false);
    if (!r.eligible) expect(r.reasons[0]).toContain("21 years old");
  });
  it("a value outside every band is ineligible", () => {
    const r = rateMotor(risk(), { ...t, bands: { sedan: [] } }, ctx);
    expect(r.eligible).toBe(false);
  });
  it("an unrated driver age is ineligible", () => {
    const r = rateMotor(risk({ driverAge: 80 }),
      { ...t, driverAgeFactors: [] }, ctx);
    expect(r.eligible).toBe(false);
  });
  it("a young driver adds excess", () => {
    const r = ok(rateMotor(risk({ driverAge: 22 }), t, ctx));
    expect(r.excess).toBe(aedF(1_500));
    expect(r.why.join(" ")).toContain("under 25");
  });
  it.each([
    [{ valueFils: fils(0n) }], [{ year: 1900 }], [{ year: 2099 }],
    [{ driverAge: 15 }], [{ driverAge: 30.5 }], [{ yearsNoClaim: -1 }],
    [{ emirate: "mars" as never }], [{ use: "rocket" as never }],
    [{ vehicleClass: "tank" as never }],
  ])("refuses a bad risk %#", (o) => {
    expect(() => rateMotor(risk(o), t, ctx)).toThrow(QuoteBuilderError);
  });
});

describe("add-ons", () => {
  it("lists every add-on as included, optional or not offered", () => {
    const r = ok(rateMotor(risk(), motorOf("falak"), ctx));
    const by = Object.fromEntries(r.addOns.map((a) => [a.code, a]));
    expect(by.agency_repair!.status).toBe("included");
    expect(by.off_road!.status).toBe("not_offered");
    expect(by.roadside_help!.status).toBe("optional");
    expect(by.roadside_help!.listPrice).toBe(aedF(120));
    expect(by.roadside_help!.price).toBe(0n); // not chosen
    expect(r.addOns).toHaveLength(6);
  });
  it("a chosen optional add-on adds to the subtotal and VAT", () => {
    const r = ok(rateMotor(risk(), motorOf("najma"),
      { ...ctx, addOns: ["roadside_help", "gcc_cover"] }));
    expect(r.addOnsTotal).toBe(aedF(320));
    expect(r.subtotal).toBe(216_000n + aedF(320));
    expect(r.vat).toBe(vatOf(r.subtotal));
    expect(r.total).toBe(r.subtotal + r.vat);
  });
  it("an included add-on is free and marked selected", () => {
    const r = ok(rateMotor(risk(), motorOf("rimal"), ctx));
    const a = r.addOns.find((x) => x.code === "roadside_help")!;
    expect([a.status, a.price, a.selected]).toEqual(["included", 0n, true]);
  });
  it("choosing one that is not offered is refused", () => {
    expect(() => rateMotor(risk(), motorOf("falak"),
      { ...ctx, addOns: ["off_road"] })).toThrow(QuoteBuilderError);
  });
  it("comprehensive-only add-ons are off on third party", () => {
    const r = ok(rateMotor(risk({ cover: "third_party" }), motorOf("falak"),
      ctx));
    expect(r.addOns.find((a) => a.code === "agency_repair")!.status)
      .toBe("not_offered");
    expect(() => rateMotor(risk({ cover: "third_party" }), motorOf("najma"),
      { ...ctx, addOns: ["agency_repair"] })).toThrow(QuoteBuilderError);
  });
  it("an unknown add-on code is refused", () => {
    expect(() => rateMotor(risk(), motorOf("najma"),
      { ...ctx, addOns: ["jetpack" as never] })).toThrow(QuoteBuilderError);
  });
});

describe("the sample panel", () => {
  it("six insurers, each answers, all differ", () => {
    expect(MOTOR_TABLES).toHaveLength(6);
    const premiums = MOTOR_TABLES.map((t) =>
      ok(rateMotor(risk(), t, ctx)).premium);
    expect(new Set(premiums).size).toBeGreaterThan(3);
    for (const t of MOTOR_TABLES) {
      expect(t.insurerName).toMatch(/ Demo (Insurance|Takaful)$/);
    }
  });
  it("makes an option and refuses an ineligible rating", () => {
    const r = rateMotor(risk(), motorOf("najma"),
      { ...ctx, addOns: ["roadside_help"] });
    const o = motorOption("o1", r);
    expect(o.product).toBe("Comprehensive");
    expect(optionNet(o)).toBe(216_000n + aedF(120));
    expect(o.addOns).toEqual([{ code: "roadside_help", included: false,
      price: aedF(120) }]);
    const bad = rateMotor(risk({ year: 2000 }), motorOf("najma"), ctx);
    expect(() => motorOption("o2", bad)).toThrow(QuoteBuilderError);
  });
});
