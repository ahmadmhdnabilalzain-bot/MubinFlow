/**
 * Fictional sample rating tables for the quotation builder's tests
 * only. Six invented insurers; none is a real company. Not product code.
 */
import { fils, type Fils } from "@payroll/engine";
import {
  AGE_BANDS,
  type AddOnTerm, type AgeBand, type MedicalPlan, type MotorInsurerTable,
  type ValueBand,
} from "../../src/quotebuilder";

/** Whole dirhams to fils. */
export const aedF = (dirhams: number): Fils => fils(BigInt(dirhams) * 100n);

const inc: AddOnTerm = { kind: "included" };
const no: AddOnTerm = { kind: "not_offered" };
const opt = (dirhams: number): AddOnTerm =>
  ({ kind: "optional", price: aedF(dirhams) });

interface MotorSpec {
  id: string;
  name: string;
  /** Comprehensive base rate for the middle band, basis points. */
  rate: number;
  tp: number;
  addOns: MotorInsurerTable["addOns"];
}

function bands(rate: number): ValueBand[] {
  return [
    { minFils: aedF(0), maxFils: aedF(50_000), rateBp: rate + 50 },
    { minFils: aedF(50_000), maxFils: aedF(150_000), rateBp: rate },
    { minFils: aedF(150_000), maxFils: null, rateBp: rate - 20 },
  ];
}

function motor(s: MotorSpec): MotorInsurerTable {
  return {
    insurerId: s.id, insurerName: s.name,
    bands: { sedan: bands(s.rate), suv: bands(s.rate + 40),
      luxury: bands(s.rate + 90), pickup: bands(s.rate + 30),
      van: bands(s.rate + 20) },
    driverAgeFactors: [
      { minAge: 17, maxAge: 24, factorBp: 13_000 },
      { minAge: 25, maxAge: 69, factorBp: 10_000 },
      { minAge: 70, maxAge: 99, factorBp: 12_000 },
    ],
    noClaimFactors: [
      { minYears: 0, factorBp: 10_000 }, { minYears: 1, factorBp: 9_500 },
      { minYears: 3, factorBp: 9_000 }, { minYears: 5, factorBp: 8_500 },
    ],
    vehicleAgeFactors: [
      { minAge: 0, factorBp: 10_000 }, { minAge: 5, factorBp: 10_500 },
      { minAge: 10, factorBp: 11_500 },
    ],
    maxVehicleAge: 15,
    useFactorsBp: { private: 10_000, business: 11_000, hire: 13_000 },
    emirateFactorsBp: { sharjah: 9_500, ajman: 9_500 },
    thirdPartyPrices: { sedan: aedF(s.tp), suv: aedF(s.tp + 200),
      luxury: aedF(s.tp + 1_000), pickup: aedF(s.tp + 300),
      van: aedF(s.tp + 400) },
    minimumPremium: aedF(1_500),
    excess: { comprehensive: aedF(500), third_party: aedF(0) },
    youngDriver: { underAge: 25, extraExcess: aedF(1_000) },
    addOns: s.addOns,
  };
}

const full = (price: (n: number) => AddOnTerm): MotorInsurerTable["addOns"] =>
  ({ agency_repair: price(450), roadside_help: price(120),
    replacement_car: price(300), personal_accident: price(150),
    gcc_cover: price(200), off_road: price(350) });

export const MOTOR_TABLES: readonly MotorInsurerTable[] = [
  motor({ id: "najma", name: "Najma Demo Insurance", rate: 300, tp: 800,
    addOns: full(opt) }),
  motor({ id: "falak", name: "Falak Demo Insurance", rate: 280, tp: 850,
    addOns: { ...full(opt), agency_repair: inc, off_road: no } }),
  motor({ id: "rimal", name: "Rimal Demo Takaful", rate: 320, tp: 750,
    addOns: { ...full(opt), roadside_help: inc, gcc_cover: inc } }),
  motor({ id: "sadaf", name: "Sadaf Demo Insurance", rate: 290, tp: 900,
    addOns: { ...full(opt), replacement_car: no, off_road: no } }),
  motor({ id: "barq", name: "Barq Demo Insurance", rate: 310, tp: 780,
    addOns: { ...full(opt), personal_accident: inc } }),
  motor({ id: "wahat", name: "Wahat Demo Takaful", rate: 270, tp: 820,
    addOns: { ...full(opt), gcc_cover: no, off_road: opt(500) } }),
];

interface PlanSpec {
  id: string;
  name: string;
  segment: MedicalPlan["segment"];
  /** Percent of the base prices (100 = as listed). */
  scale: number;
  tier: MedicalPlan["networkTier"];
  limit: number;
  copayBp: number;
  deductible: number;
  maternity: number;
  dental: number;
  optical: number;
}

const BASE: Record<AgeBand, number | null> = {
  "0-17": 2_000, "18-25": 3_000, "26-35": 3_500, "36-45": 4_500,
  "46-55": 6_500, "56-64": 9_500, "65+": null,
};

function plan(s: PlanSpec): MedicalPlan {
  const premiumByBand: MedicalPlan["premiumByBand"] = {};
  for (const b of AGE_BANDS) {
    const base = BASE[b];
    if (base !== null) premiumByBand[b] = aedF(base * s.scale / 100);
  }
  return {
    insurerId: s.id, insurerName: s.name, planId: `${s.id}-${s.segment}`,
    planName: s.segment === "group" ? "Company Plus" : "Family Care",
    segment: s.segment, minMembers: s.segment === "group" ? 5 : 1,
    emirates: ["dubai", "abu_dhabi", "sharjah"],
    annualLimit: aedF(s.limit), networkTier: s.tier,
    outpatientCopayBp: s.copayBp, deductible: aedF(s.deductible),
    maternityLimit: aedF(s.maternity), dentalLimit: aedF(s.dental),
    opticalLimit: aedF(s.optical),
    waitingMonths: { preExisting: 6, maternity: s.maternity > 0 ? 10 : 0 },
    premiumByBand,
    emirateFactorsBp: { sharjah: 9_000 },
    groupDiscounts: s.segment === "group"
      ? [{ minMembers: 10, discountBp: 300 },
        { minMembers: 20, discountBp: 500 }]
      : [],
  };
}

const INSURERS: readonly [string, string, number][] = [
  ["najma", "Najma Demo Insurance", 100], ["falak", "Falak Demo Insurance", 95],
  ["rimal", "Rimal Demo Takaful", 105], ["sadaf", "Sadaf Demo Insurance", 98],
  ["barq", "Barq Demo Insurance", 102], ["wahat", "Wahat Demo Takaful", 92],
];

export const MEDICAL_PLANS: readonly MedicalPlan[] = INSURERS.flatMap(
  ([id, name, scale]) => (["individual", "group"] as const).map((segment) =>
    plan({ id, name, segment, scale, tier: "standard", limit: 500_000,
      copayBp: 2_000, deductible: 100, maternity: 15_000, dental: 1_500,
      optical: 500 })),
);

export const planOf = (id: string, seg: MedicalPlan["segment"]): MedicalPlan =>
  MEDICAL_PLANS.find((p) => p.insurerId === id && p.segment === seg)!;
export const motorOf = (id: string): MotorInsurerTable =>
  MOTOR_TABLES.find((t) => t.insurerId === id)!;
