import { describe, expect, it } from "vitest";
import {
  QuoteBuilderError, medicalOption, rateMedical, planTerms,
  type AgeBand, type MedicalRated, type MedicalRisk, type Relation,
} from "../../src/quotebuilder";
import { MEDICAL_PLANS, aedF, planOf } from "../fixtures/quotebuilder-tables";

const ok = (r: ReturnType<typeof rateMedical>): MedicalRated => {
  if (!r.eligible) throw new Error(r.reasons.join(" "));
  return r;
};
const m = (ageBand: AgeBand, relation: Relation = "dependant") =>
  ({ ageBand, relation });
const family = (emirate: MedicalRisk["emirate"] = "dubai"): MedicalRisk => ({
  line: "medical", emirate, kind: "individual",
  members: [m("36-45", "self"), m("36-45", "spouse"), m("0-17", "child"),
    m("0-17", "child")] });
const sme = (): MedicalRisk => ({ line: "medical", emirate: "dubai",
  kind: "group", members: [
    ...Array.from({ length: 10 }, () => m("26-35", "employee")),
    ...Array.from({ length: 10 }, () => m("36-45", "employee")),
    ...Array.from({ length: 5 }, () => m("46-55", "employee"))] });

describe("rateMedical: a family of four", () => {
  const p = planOf("najma", "individual");
  it("adds each member's band premium", () => {
    const r = ok(rateMedical(family(), p));
    // 4,500 + 4,500 + 2,000 + 2,000 = AED 13,000
    expect(r.members.map((x) => x.premium)).toEqual(
      [aedF(4_500), aedF(4_500), aedF(2_000), aedF(2_000)]);
    expect(r.grossPremium).toBe(aedF(13_000));
    expect(r.groupDiscount).toBe(0n);
    expect(r.premium).toBe(aedF(13_000));
    expect(r.vat).toBe(aedF(650));
    expect(r.total).toBe(aedF(13_650));
    expect(r.excess).toBe(aedF(100));
    expect(r.why).toHaveLength(6); // 4 members, the sum, VAT
  });
  it("applies the emirate factor per member, half up", () => {
    const r = ok(rateMedical(family("sharjah"), p));
    expect(r.members.map((x) => x.premium)).toEqual(
      [aedF(4_050), aedF(4_050), aedF(1_800), aedF(1_800)]);
    expect(r.premium).toBe(aedF(11_700));
  });
  it("rounds the factor half up to the fil", () => {
    const odd = { ...p, premiumByBand: { "0-17": 5n as never },
      emirateFactorsBp: { dubai: 5_000 } };
    const r = ok(rateMedical({ ...family(),
      members: [m("0-17"), m("0-17")] }, odd as never));
    expect(r.members.map((x) => x.premium)).toEqual([3n, 3n]); // 2.5 -> 3
    expect(r.vat).toBe(0n); // 6 fils x 5% = 0.3 -> 0
  });
  it("lists the benefits for a comparison", () => {
    const t = planTerms(p);
    expect(t[0]).toBe("Annual limit: AED 500,000.00");
    expect(t).toContain("Outpatient co-pay: 20%");
    expect(t).toContain("Maternity: up to AED 15,000.00, after 10 months");
    expect(t).toContain("Dental: up to AED 1,500.00");
    const bare = planTerms({ ...p, maternityLimit: 0n as never,
      dentalLimit: 0n as never });
    expect(bare).toContain("Maternity: not covered");
    expect(bare).toContain("Dental: not covered");
  });
});

describe("rateMedical: an SME group of 25", () => {
  const p = planOf("najma", "group");
  it("sums 25 members then takes the 5% group discount", () => {
    const r = ok(rateMedical(sme(), p));
    // 10 x 3,500 + 10 x 4,500 + 5 x 6,500 = AED 112,500
    expect(r.members).toHaveLength(25);
    expect(r.grossPremium).toBe(aedF(112_500));
    expect(r.groupDiscount).toBe(aedF(5_625)); // 20+ members: 5%
    expect(r.premium).toBe(aedF(106_875));
    expect(r.vat).toBe(534_375n); // 5% of 10,687,500 fils
    expect(r.total).toBe(11_221_875n);
  });
  it("uses the highest discount tier reached", () => {
    const g = (n: number): MedicalRisk => ({ ...sme(),
      members: Array.from({ length: n }, () => m("26-35", "employee")) });
    const d = (n: number): bigint => ok(rateMedical(g(n), p)).groupDiscount;
    expect(d(5)).toBe(0n);
    expect(d(10)).toBe(aedF(35_000 * 300 / 10_000)); // 3% of 35,000
    expect(d(19)).toBe(aedF(66_500 * 300 / 10_000));
    expect(d(20)).toBe(aedF(70_000 * 500 / 10_000));
  });
  it("rounds the group discount half up", () => {
    const odd = { ...p, premiumByBand: { "26-35": 10n as never },
      emirateFactorsBp: {},
      groupDiscounts: [{ minMembers: 5, discountBp: 500 }],
      minMembers: 5 };
    const r = ok(rateMedical({ ...sme(), members: Array.from({ length: 5 },
      () => m("26-35")) }, odd as never)); // 50 fils x 5% = 2.5 -> 3
    expect(r.groupDiscount).toBe(3n);
    expect(r.premium).toBe(47n);
  });
  it("an individual risk never gets a group discount", () => {
    const solo = ok(rateMedical(family(), planOf("najma", "individual")));
    expect(solo.groupDiscount).toBe(0n);
  });
});

describe("rateMedical: eligibility and guards", () => {
  const p = planOf("najma", "individual");
  it("the wrong segment is ineligible", () => {
    expect(rateMedical(sme(), p).eligible).toBe(false);
    expect(rateMedical(family(), planOf("najma", "group")).eligible)
      .toBe(false);
  });
  it("an emirate the plan is not sold in is ineligible", () => {
    const r = rateMedical(family("fujairah"), p);
    expect(r.eligible).toBe(false);
    if (!r.eligible) expect(r.reasons[0]).toContain("fujairah");
  });
  it("too few members for a group plan is ineligible", () => {
    const small = { ...sme(), members: sme().members.slice(0, 4) };
    expect(rateMedical(small, planOf("najma", "group")).eligible)
      .toBe(false);
  });
  it("an age band the plan does not price is ineligible", () => {
    const r = rateMedical({ ...family(), members: [m("65+", "parent")] }, p);
    expect(r.eligible).toBe(false);
    if (!r.eligible) expect(r.reasons[0]).toContain("65+");
  });
  it("refuses a bad risk", () => {
    expect(() => rateMedical({ ...family(), members: [] }, p))
      .toThrow(QuoteBuilderError);
    expect(() => rateMedical({ ...family(), members: [m("99+" as never)] }, p))
      .toThrow(QuoteBuilderError);
    expect(() => rateMedical({ ...family(), emirate: "mars" as never }, p))
      .toThrow(QuoteBuilderError);
    expect(() => rateMedical({ ...family(), kind: "club" as never }, p))
      .toThrow(QuoteBuilderError);
  });
  it("is deterministic and makes an option", () => {
    expect(rateMedical(family(), p)).toEqual(rateMedical(family(), p));
    const o = medicalOption("m1", rateMedical(family(), p));
    expect(o.line).toBe("medical");
    expect(o.product).toBe("Family Care");
    expect(o.premium).toBe(aedF(13_000));
    expect(o.terms.length).toBe(8);
    expect(() => medicalOption("m2", rateMedical(sme(), p)))
      .toThrow(QuoteBuilderError);
  });
  it("the sample panel: six insurers, a plan each way, all priced", () => {
    expect(MEDICAL_PLANS).toHaveLength(12);
    const prices = MEDICAL_PLANS.filter((x) => x.segment === "individual")
      .map((x) => ok(rateMedical(family(), x)).premium);
    expect(new Set(prices).size).toBe(6);
    for (const x of MEDICAL_PLANS) {
      expect(x.insurerName).toMatch(/ Demo (Insurance|Takaful)$/);
    }
  });
});
